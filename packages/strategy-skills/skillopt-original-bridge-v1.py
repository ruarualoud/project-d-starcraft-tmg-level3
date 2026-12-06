"""Project D transport/environment adapter for the unmodified, pinned SkillOpt trainer.
No provider SDK, credentials or Rules implementation lives in this process.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import random
import sys
import threading
import types

PROTOCOL = "project_d_skillopt_rpc_v1"
_wire = sys.stdout
_write_lock = threading.Lock()
_pending = {}
_counts = {}
_lock = threading.Lock()

class HostStopped(BaseException):
    pass

def send(value):
    with _write_lock:
        _wire.write(json.dumps(value, ensure_ascii=False) + "\n")
        _wire.flush()

def receive():
    for line in sys.stdin:
        try:
            reply = json.loads(line)
            with _lock:
                entry = _pending.get(reply.get("id"))
            if entry:
                entry["reply"] = reply
                entry["event"].set()
        except Exception as exc:
            send({"type": "protocol_error", "message": str(exc)})
    with _lock:
        for entry in _pending.values():
            entry["reply"] = {"error": {"code": "HOST_PIPE_CLOSED"}}
            entry["event"].set()

def rpc(operation, payload):
    canonical = json.dumps({"operation": operation, "payload": payload}, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    digest = hashlib.sha256(canonical.encode()).hexdigest()
    with _lock:
        occurrence = _counts.get(digest, 0)
        _counts[digest] = occurrence + 1
        key = digest + ":" + str(occurrence)
        entry = {"event": threading.Event()}
        _pending[key] = entry
    send({"type": "request", "protocol": PROTOCOL, "id": key, "operation": operation, "payload": payload})
    entry["event"].wait()
    reply = entry["reply"]
    with _lock:
        _pending.pop(key, None)
    if reply.get("error"):
        raise HostStopped(json.dumps(reply["error"], ensure_ascii=False))
    return reply["result"]

def install_provider(source_root):
    # Explicit dependency injection at the original provider port only.
    provider = types.ModuleType("skillopt.model")
    provider.__path__ = [str(source_root / "skillopt" / "model")]
    def configure(*args, **kwargs):
        if any(value for key, value in kwargs.items() if "api_key" in key):
            raise HostStopped("Provider credentials must remain in the Host")
    names = ["configure_azure_openai", "configure_claude_code_exec", "configure_codex_exec_from_config",
             "configure_copilot_chat", "configure_copilot_exec", "configure_cursor_exec", "configure_minimax_chat",
             "configure_openai_compatible", "configure_qwen_chat", "set_optimizer_backend", "set_optimizer_deployment",
             "set_reasoning_effort", "set_target_backend", "set_target_deployment"]
    for name in names:
        setattr(provider, name, configure)
    provider.get_qwen_thinking_modes = lambda: {}
    totals = {}
    def chat_optimizer(**kwargs):
        reply = rpc("optimizer", kwargs)
        if not isinstance(reply.get("text"), str):
            raise HostStopped("OPTIMIZER_REPLY_MISSING_TEXT")
        usage = reply.get("usage", {})
        for stage in (kwargs.get("stage", "optimizer"), "_total"):
            row = totals.setdefault(stage, {"calls": 0, "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0})
            row["calls"] += 1
            row["prompt_tokens"] += usage.get("input_tokens", usage.get("prompt_tokens", 0))
            row["completion_tokens"] += usage.get("output_tokens", usage.get("completion_tokens", 0))
            row["total_tokens"] = row["prompt_tokens"] + row["completion_tokens"]
        return reply["text"], usage
    provider.chat_optimizer = chat_optimizer
    provider.get_token_summary = lambda: {k: dict(v) for k, v in totals.items()}
    sys.modules["skillopt.model"] = provider

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    source = Path(args.source).resolve()
    manifest = json.loads(Path(args.manifest).read_text())
    output = Path(args.output).resolve()
    output.mkdir(parents=True, exist_ok=True)
    sys.path.insert(0, str(source))
    install_provider(source)
    sys.stdout = sys.stderr  # Original trainer logging never pollutes the RPC channel.
    threading.Thread(target=receive, daemon=True).start()
    from skillopt.envs.base import EnvAdapter
    from skillopt.envs.task_output import task_output_segment
    from skillopt.engine.trainer import ReflACTTrainer

    class ProjectDAdapter(EnvAdapter):
        def setup(self, cfg):
            super().setup(cfg)
            self.analyst_workers = cfg["analyst_workers"]
            self.failure_only = cfg.get("failure_only", False)
            self.minibatch_size = cfg["minibatch_size"]
            self.edit_budget = cfg["edit_budget"]
        def _environment(self, split, count, seed):
            rows = [dict(x, split=split, seed=seed) for x in manifest["cases"] if x["split"] == split]
            if count > len(rows) or count < 1:
                raise HostStopped("SCENARIO_COUNT_OUTSIDE_REGISTERED_SPLIT")
            if split == "train":
                random.Random(seed).shuffle(rows)
            return rows[:count]
        def build_train_env(self, batch_size, seed, **kwargs):
            return self._environment("train", batch_size, seed)
        def build_eval_env(self, env_num, split, seed, **kwargs):
            return self._environment({"valid_seen": "val", "valid_unseen": "test"}.get(split, split), env_num, seed)
        def rollout(self, env_manager, skill_content, out_dir, **kwargs):
            purpose = os.path.relpath(out_dir, output)
            reply = rpc("rollout", {"cases": env_manager, "skillContent": skill_content, "purpose": purpose})
            rows = reply.get("results")
            if not isinstance(rows, list) or sorted(str(x.get("id")) for x in rows) != sorted(x["id"] for x in env_manager):
                raise HostStopped("ROLLOUT_COVERAGE_MISMATCH")
            public_rows = []
            for row in rows:
                for field in ("hard", "soft"):
                    value = row.get(field)
                    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not 0 <= value <= 1:
                        raise HostStopped("ROLLOUT_INVALID_METRIC:" + field)
                conv = row.get("conversation")
                if not isinstance(conv, list) or not conv:
                    raise HostStopped("ROLLOUT_PUBLIC_TRAJECTORY_MISSING")
                destination = Path(out_dir) / "predictions" / task_output_segment(row["id"], map_unsafe=True)
                destination.mkdir(parents=True, exist_ok=True)
                (destination / "conversation.json").write_text(json.dumps(conv, ensure_ascii=False))
                public_rows.append({k: v for k, v in row.items() if k != "conversation"})
            Path(out_dir).mkdir(parents=True, exist_ok=True)
            (Path(out_dir) / "results.json").write_text(json.dumps(public_rows, ensure_ascii=False))
            return public_rows
        def get_task_types(self):
            return sorted(set(x.get("task_type", "starcraft-tmg") for x in manifest["cases"]))

    cfg = dict(manifest["config"])
    if cfg.get("analyst_workers", 1) != 1:
        raise HostStopped("PARALLEL_REPLAY_ORDER_NOT_YET_SUPPORTED")
    cfg.update(out_root=str(output), skill_init=str(output / "initial-skill.md"),
               optimizer_backend="openai_compatible", target_backend="openai_compatible", model_backend="openai_compatible")
    (output / "initial-skill.md").write_text(manifest["skillContent"])
    result = ReflACTTrainer(cfg, ProjectDAdapter()).train()
    send({"type": "complete", "result": result})

if __name__ == "__main__":
    try:
        main()
    except HostStopped as exc:
        send({"type": "stopped", "reason": str(exc)})
        sys.exit(2)
    except BaseException as exc:
        send({"type": "failed", "errorType": type(exc).__name__, "message": str(exc)})
        raise
