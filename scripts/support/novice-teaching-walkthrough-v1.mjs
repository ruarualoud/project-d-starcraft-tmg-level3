// Black-box student. Does not read the engine, legal menu, React state, room
// requests, action IDs or a recorded move sequence. Stop on ambiguous instructions.
import assert from 'node:assert/strict';

export async function selectLesson(page, name) {
  await page.getByTestId('first-round-teacher')
    .getByRole('button',{name,exact:true}).click({timeout:120000});
}
export async function askTeacher(page, question) {
  const panel=page.getByTestId('first-round-teacher');
  await panel.getByLabel('向当前副官提问').fill(question);
  const returned=page.waitForResponse(r=>r.request().method()==='POST' &&
    /\/turns$/.test(new URL(r.url()).pathname), {timeout:145000});
  await selectLesson(page,'请副官讲解');
  const response=await returned;
  assert.equal(response.ok(),true);
  const result=(await response.json()).result;
  assert.equal(result.ok,true,result.reason);
  const meta=result.replies[0].promptLayers.teaching;
  const label=panel.getByTestId('teacher-reply');
  await label.filter({hasText:result.replies[0].content.slice(0,12)}).waitFor({timeout:120000});
  return {question,reply:await label.innerText(),...meta};
}

export async function viewLesson(page) {
  const panel=page.getByTestId('first-round-teacher');
  const hint=await panel.getByTestId('teacher-instruction').innerText({timeout:480000});
  const focus=page.getByTestId('teacher-focus');
  const revision=await page.locator('[aria-label^="状态修订"]').first().getAttribute('aria-label',{timeout:480000});
  const count=await focus.count();
  if (count>1) throw Error('AMBIGUOUS_HIGHLIGHT');
  if(count===1 && await focus.isVisible()) {
    const label=await focus.getAttribute('aria-label');
    if(label && hint.includes('「'+label+'」')) return {hint,revision,label};
  }
  if(count===0 && hint.includes('第一轮已结算') && await page.getByTestId('battle-status-heading').isVisible()) {
    const scores=page.getByTestId('battle-score');
    if(await scores.count()===2 && await scores.first().isVisible() && await scores.last().isVisible()) {
      const numbers=(await scores.allInnerTexts()).map(t=>Number(t.split(':').pop().trim()));
      if(numbers.every(Number.isFinite) && hint.includes(numbers.join(' ∶ ')))
        return {hint,revision,done:true,scores:numbers};
    }
  }
  const ring=page.getByTestId('teacher-landing');
  if(hint.includes('青色圆环') && await ring.isVisible())return {hint,revision,point:true};
  // A highlighted control can say what to wait for AFTER pressing it.
  // Only classify a passive hint as waiting when no guided input is shown.
  if(count===0 && /当前等对方|等待裁判|请等本席同步|正在读取|正在提交|正在校验|正在核对/.test(hint)) return {hint,revision,wait:true};
  return {hint,revision,unclear:true};
}

export async function followLesson(page,lesson) {
  if(lesson.point) {
    const marker=page.getByTestId('teacher-landing');
    await marker.scrollIntoViewIfNeeded();
    const box=await marker.boundingBox();
    assert.ok(box && box.width>0 && box.height>0,'visible practice marker');
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  } else {
    assert.ok(lesson.label && lesson.hint.includes('「'+lesson.label+'」'));
    const b=page.getByTestId('teacher-focus');
    assert.equal(await b.getAttribute('aria-label'),lesson.label);
    // A button can report a nonzero box inside a zero-height reserve panel.
    // Never force a click through a collapsed scroll view.
    const clipped=await b.evaluate(element=>{
      for(let a=element.parentElement;a;a=a.parentElement) {
        if(a.clientHeight===0 && /auto|hidden|scroll/.test(getComputedStyle(a).overflowY))return true;
      }
      return false;
    });
    assert.ok(!clipped,'COLLAPSED_ACTION_LIST');
    await b.click({timeout:480000});
  }
}

// The other seat is also a student. Track only visible prompt changes.
// No second click on unchanged confirmation, and no hidden-state fallback.
export async function walkFirstRound(pages,record,ask,limit=100) {
  const last=[null,null];
  const reviewed=new Map();
  let idle=0, requestStart=0;
  for(let n=0;n<limit;) {
    let moved=false, processing=false;
    for(const [i,page] of pages.entries()) {
      const lesson=await viewLesson(page);
      const id=JSON.stringify([lesson.revision,lesson.hint,lesson.label]);
      if(lesson.done) {
        if(!reviewed.has(i))await record({seat:i,...lesson});
        reviewed.set(i,lesson);
        if(reviewed.size===pages.length) {
          assert.deepEqual(reviewed.get(0).scores,reviewed.get(1).scores);
          return reviewed.get(0);
        }
        continue;
      }
      if(lesson.wait && await page.getByTestId('teacher-elapsed').isVisible())processing=true;
      if(lesson.wait||last[i]===id||lesson.unclear) {
        if (idle>8 && !lesson.wait && (lesson.unclear || last[i]===id)) {
          await record({seat:i,blocked:true,...lesson});
          throw Error('PROMPT_DID_NOT_ADVANCE');
        }
        continue;
      }
      if(i===0 && ask) await ask(page,lesson);
      if(JSON.stringify(await viewLesson(page))!==JSON.stringify(lesson))continue;
      await record({seat:i,...lesson});
      await followLesson(page,lesson);
      last[i]=id;
      n++; moved=true;idle=0;
      break;
    }
    // A visible in-flight request has its own deadline. Do not spend the
    // inactivity allowance on a slow referee or send a second confirmation.
    if(moved || !processing) requestStart=0;
    else if(!requestStart)requestStart=Date.now();
    if(!moved && (processing ? Date.now()-requestStart>1_260_000 : ++idle>=110)) {
      for(const [i,p] of pages.entries())await record({seat:i,blocked:true,...await viewLesson(p)});
      throw Error('STUDENT_NEEDS_HELP');
    }
    await pages[0].waitForTimeout(moved?550:1600);
  }
  throw Error('WALK_LIMIT');
}
