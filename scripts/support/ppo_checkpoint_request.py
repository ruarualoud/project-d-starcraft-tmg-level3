"""Bind a rolling PPO checkpoint request to its staged filename."""


def checkpoint_request_row(row, *, room, revision):
    """Share the producer and consumer check for the rolling checkpoint lane.

    The consumer supplies the room and revision from its configured slot.
    Older producers omitted the filename from their request projection.
    """
    if (
        type(revision) is not int
        or not 0 <= revision <= 4096
        or type(row.get("revision")) is not int
        or row["revision"] != revision
        or row.get("room") != room
        or row.get("kind") != "checkpoint"
    ):
        raise ValueError("checkpoint request differs from its room or revision")

    filename = f"r{revision:06d}.zip"
    if "file" in row and row["file"] != filename:
        raise ValueError("checkpoint request filename differs from its revision")

    return {**row, "file": filename}
