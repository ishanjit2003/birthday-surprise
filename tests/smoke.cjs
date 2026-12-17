/* No dependencies. Run: node tests/smoke.cjs */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
for (const file of ['css/styles.css', 'js/portrait-data.js', 'js/app.js']) {
  assert(html.includes(file), 'Missing resource: ' + file);
  assert(fs.existsSync(path.join(root, file)));
}
const source = read('js/portrait-data.js') + '\n' + read('js/app.js');
for (const mobile of [true, false]) {
  let ids = 0, now = 100, scrolls = 0;
  const queue = new Map();
  const ctx = {fillText(){}, clearRect(){}, drawImage(){}, save(){}, restore(){}, translate(){}, scale(){}};
  const elements = {};
  function element(id) {
    return elements[id] ??= {
      id, width:1248, height:1776,
      classList: {add(){}, remove(){}}, style:{},
      getContext(){return ctx;}, addEventListener(){}, replaceChildren(){}, append(){},
      getBoundingClientRect(){return {left:0, top:0, width:350, height:498};}
    };
  }
  const sandbox = {
    document:{getElementById:element, createElement:element, body:element('body'), addEventListener(){}},
    window:{scrollTo(){scrolls++;}},
    matchMedia:query=>({matches:query.includes('pointer') && mobile}),
    console, atob, Uint8Array, Math,
    performance:{now:()=>now},
    requestAnimationFrame:fn=>{queue.set(++ids,fn);return ids;},
    cancelAnimationFrame:id=>queue.delete(id), setTimeout:()=>1
  };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  const run = js => vm.runInContext(js, sandbox);
  assert.equal(run('bytes.length'), 132 * 144 * 3);
  assert.equal(run('glyphs.length'), 132 * 144);
  run('reveal()');
  assert.equal(scrolls, mobile ? 1 : 0);
  function tick(t) {
    now=t;
    const pending=[...queue.values()];
    queue.clear();
    pending.forEach(fn=>fn(t));
  }
  for(let t=150;t<7100;t+=50)tick(t);
  assert.equal(run('stage'), 2);
  assert.equal(queue.size, 0, 'Finished portrait should not draw continuously');
  run('ripples.push({x:624,y:888,t:performance.now()});enqueue()');
  for(let t=7150;t<8450;t+=50)tick(t);
  assert.equal(queue.size, 0);
  run('reveal()');
  assert.equal(run('stage'), 1);
  assert.equal(run('settledFlags.reduce((a,b)=>a+b,0)'), 0);
  console.log((mobile ? 'Mobile' : 'Desktop') + ' reveal, idle rendering, touch effects and replay: passed');
}
