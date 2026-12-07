import asyncio, json, subprocess, sys
from playwright.async_api import async_playwright
O = '/home/claude/piano/site/out'
def schedule(json_path, speed=0.8, start=0, count=40, gap=0.35, lead=2.0, **kw):
    S = json.load(open(json_path))['steps'][start:start + count]; t0 = S[0]['t']
    return [lead + (st['t'] - t0) / speed + k * gap for k, st in enumerate(S)]
async def one(b, job):
    page, wav, secs = job['page'], job['wav'], job.get('secs', 30)
    sched = schedule(f'{O}/{page.split("/")[0]}/{job["json"]}', **job.get('opts', {}))
    pg = await b.new_page(viewport={'width': 1280, 'height': 860})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'http://localhost:8772/{page}'); await pg.wait_for_timeout(1000)
    if 'diag' in job: await pg.evaluate(f'() => {{ window.piano.mic.diag = {job["diag"]}; }}')
    if 'sens' in job: await pg.evaluate(f'() => {{ window.piano.mic.sens = {job["sens"] / 100}; }}')
    await pg.evaluate('''async (u) => { const P = window.piano; window.__acc = []; let last = P.state.i;
        await P.micTest(u); P.mic.log = P.mic.log || []; if (window.__diag) P.mic.diag = window.__diag;
        setInterval(() => { if (P.state.i !== last) { for (let k = last; k < P.state.i; k++) window.__acc.push([k, P.mic.testEl ? P.mic.testEl.currentTime : -1]); last = P.state.i; } }, 5); }''', f'/_test/{wav}')
    await pg.wait_for_timeout(secs * 1000)
    acc = dict((k, t) for k, t in await pg.evaluate('() => window.__acc'))
    if job.get('detail'):
        for r in await pg.evaluate('() => window.piano.mic.log'):
            if job['detail'][0] <= r[0] <= job['detail'][1]: print('   ', r)
    final = await pg.evaluate('() => window.piano.state.i')
    await pg.close()
    played = [k for k, t in enumerate(sched) if t < secs - 1]
    early = [k for k in acc if k < len(sched) and acc[k] < sched[k] - 0.05] + [k for k in acc if k >= len(sched)]
    ontime = [k for k in played if k in acc and sched[k] - 0.05 <= acc[k] <= sched[k] + 0.6]
    late = [k for k in played if k in acc and acc[k] > sched[k] + 0.6]
    stuck = [k for k in played if k not in acc]
    name = job.get('name', wav)
    if job.get('detail'):
        log = job['_log'] if '_log' in job else None
        for k in range(min(len(sched), 40)):
            if k in job.get('steps', range(18)): print(f'   step {k:2d} played {sched[k]:6.2f}  accepted {acc.get(k, float("nan")):6.2f}  ({acc.get(k, float("nan")) - sched[k]:+.2f} s)')
    if job.get('wrong'):
        print(f'{name:30s} wrong notes played: {len(played)} steps; accepted anyway: {len(acc)}', errs[:1] or '')
    else:
        print(f'{name:30s} played {len(played):3d} | on time {len(ontime):3d} | late {len(late):2d} {late[:8]} | early {len(early):2d} {sorted(early)[:8]} | still waiting at {final}', errs[:1] or '')
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', '8772'], cwd=O, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
            for job in json.loads(sys.argv[1]): await one(b, job)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
