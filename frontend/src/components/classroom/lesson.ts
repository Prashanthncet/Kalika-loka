/**
 * Pure classroom logic shared by the player and the offline export (no React, no DOM at import time).
 * Tested from backend/src/lib/classroom/classroom.test.ts.
 */

export type SceneType = "slide" | "whiteboard" | "quiz" | "discussion";
export type Who = "Arjun" | "Meera";
export type Aside = { who: Who; q: string; a: string };
export type SlideScene = { type: "slide"; heading: string; bullets: string[]; example: string; narration: string; kn?: string; aside?: Aside };
export type WhiteboardScene = { type: "whiteboard"; heading: string; steps: { write: string; say: string }[]; kn?: string; aside?: Aside };
export type QuizQuestion = { q: string; options: string[]; answer: number; why: string };
export type QuizScene = { type: "quiz"; questions: QuizQuestion[] };
export type DiscussionScene = { type: "discussion"; prompt: string; turns: { name: Who; line: string }[]; kn?: string };
export type Scene = SlideScene | WhiteboardScene | QuizScene | DiscussionScene;
export type OutlineScene = { type: SceneType; title: string; goal: string };

export type Lesson = {
  id: string;
  title: string;
  topic: string;
  level: string;
  length: "short" | "normal";
  status: "ready" | "in_progress" | "finished";
  sourceTitle?: string;
  outline: OutlineScene[];
  scenes: (Scene | null)[];
  progress: number;
  quiz: { scene: number; correct: number; total: number }[];
};

export type Speaker = "teacher" | "arjun" | "meera" | "student" | "rohan";
/** One spoken line. `cue` tells the stage what to reveal while it is spoken (e.g. whiteboard step 2). */
export type Line = { speaker: Speaker; text: string; lang?: "en" | "kn" | "te" | "hi"; cue?: number; callOn?: boolean };

export const CAST: Record<Speaker, { name: string; initials: string; role: string }> = {
  teacher: { name: "Ms. Kavya", initials: "K", role: "Teacher" },
  arjun: { name: "Arjun", initials: "A", role: "Asks why" },
  meera: { name: "Meera", initials: "M", role: "Asks for examples" },
  student: { name: "You", initials: "You", role: "Student" },
  rohan: { name: "Rohan", initials: "R", role: "Debater" },
};

const whoToSpeaker = (w: string): Speaker => (/meera/i.test(w) ? "meera" : "arjun");

/**
 * The narration script for a scene. Quiz and discussion scripts stop where the student must act;
 * the player continues them after the student answers.
 */
export function sceneScript(s: Scene, opts: { kn?: boolean; studentName?: string } = {}): Line[] {
  const out: Line[] = [];
  const kn = (t?: string) => {
    if (opts.kn && t) out.push({ speaker: "teacher", text: t, lang: "kn" });
  };
  switch (s.type) {
    case "slide":
      out.push({ speaker: "teacher", text: s.narration, cue: 0 });
      if (s.aside) {
        out.push({ speaker: whoToSpeaker(s.aside.who), text: s.aside.q, cue: 1 });
        out.push({ speaker: "teacher", text: s.aside.a, cue: 1 });
      }
      if (s.example) {
        if (!s.aside || s.aside.who !== "Meera") out.push({ speaker: "meera", text: "Could you give us an example, ma'am?", cue: 2 });
        out.push({ speaker: "teacher", text: `Sure. ${s.example}`, cue: 2 });
      }
      kn(s.kn);
      break;
    case "whiteboard":
      s.steps.forEach((st, i) => out.push({ speaker: "teacher", text: st.say || st.write, cue: i }));
      if (s.aside) {
        out.push({ speaker: whoToSpeaker(s.aside.who), text: s.aside.q, cue: s.steps.length - 1 });
        out.push({ speaker: "teacher", text: s.aside.a, cue: s.steps.length - 1 });
      }
      kn(s.kn);
      break;
    case "quiz":
      out.push({ speaker: "teacher", text: `Quick check: ${s.questions.length} question${s.questions.length === 1 ? "" : "s"}. Take your time and choose one answer each.` });
      break;
    case "discussion":
      out.push({ speaker: "teacher", text: s.prompt, cue: 0 });
      s.turns.forEach((t, i) => out.push({ speaker: whoToSpeaker(t.name), text: t.line, cue: i + 1 }));
      kn(s.kn);
      out.push({ speaker: "teacher", text: `Thank you both. ${opts.studentName ? `${opts.studentName}, ` : ""}now I'd like to hear from you. Please answer in two or three sentences.`, callOn: true });
      break;
  }
  return out;
}

/** Same rule as the server: one point per question whose pick equals the stored answer index. */
export function gradeQuiz(questions: { answer: number }[], picks: (number | null)[]) {
  const correct = questions.reduce((n, q, i) => n + (picks[i] === q.answer ? 1 : 0), 0);
  return { correct, total: questions.length };
}

export function quizVerdict(correct: number, total: number) {
  if (!total) return "";
  if (correct === total) return "All correct. Well done!";
  if (correct / total >= 0.5) return "Good work. Read the notes for the ones you missed.";
  return "Let's review the notes below. Mistakes are how we learn.";
}

/** Rough seconds a line takes to say at a given rate (used when the browser has no speech voices). */
export function lineSeconds(text: string, rate = 1) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.6, (words / 2.6) / rate);
}

/* ─────────────── Offline export: one self-contained HTML file ─────────────── */

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (s: string) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
/** JSON safe to place inside <script>: no "</script>", no HTML comment openers, no line separators. */
export const scriptJson = (v: unknown) =>
  JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

export function exportFileName(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return `akshara-loka-${slug || "lesson"}.html`;
}

/**
 * Build a single offline HTML file for a lesson: inline CSS + JS, no network. Slides, an animated chalk board,
 * a quiz graded in the page, discussion prompts, and narration through the reader's own speechSynthesis.
 * Scenes that were never generated are left out.
 */
export function buildLessonHtml(lesson: Pick<Lesson, "title" | "topic" | "level" | "outline" | "scenes">, opts: { kn?: boolean; exportedAt?: string } = {}) {
  const scenes = lesson.outline
    .map((o, i) => ({ title: o.title, scene: lesson.scenes[i] }))
    .filter((x): x is { title: string; scene: Scene } => !!x.scene)
    .map((x) => ({ title: x.title, scene: x.scene, script: sceneScript(x.scene, { kn: opts.kn }) }));
  const data = { title: lesson.title, topic: lesson.topic, level: lesson.level, scenes, cast: CAST };
  const date = opts.exportedAt ?? new Date().toISOString().slice(0, 10);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(lesson.title)} · Akshara Loka classroom</title>
<style>${EXPORT_CSS}</style>
</head>
<body>
<header class="top"><p class="eyebrow">Akshara Loka · offline lesson · ${escapeHtml(lesson.level)}</p><h1>${escapeHtml(lesson.title)}</h1><p class="sub">Topic: ${escapeHtml(lesson.topic)} · ${scenes.length} scene${scenes.length === 1 ? "" : "s"} · saved ${escapeHtml(date)}</p></header>
<main id="app"><noscript><p>Turn on JavaScript to use this lesson.</p></noscript></main>
<footer class="foot">Made with Akshara Loka on your own computer. Narration uses your browser's voices; quiz answers are checked in this page.</footer>
<script id="lesson-data" type="application/json">${scriptJson(data)}</script>
<script>${EXPORT_JS}</script>
</body>
</html>`;
}

const EXPORT_CSS = `
*{box-sizing:border-box}body{margin:0;background:#f4eee4;color:#1b1511;font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
.top,.foot,main{max-width:860px;margin:0 auto;padding:20px}.eyebrow{text-transform:uppercase;letter-spacing:.14em;font-size:12px;color:#b45f2b;font-weight:700;margin:0}
h1{font-size:clamp(28px,6vw,44px);line-height:1.05;letter-spacing:-.03em;margin:.3em 0}.sub,.foot{color:#6b5d50;font-size:14px}
.stage{background:radial-gradient(120% 80% at 50% -10%,#5a3a22 0%,#24160f 60%);color:#f4eee4;border-radius:24px;padding:18px;box-shadow:0 30px 60px -30px rgba(40,22,10,.6)}
.nav{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:14px 0;flex-wrap:wrap}
button{font:inherit;border-radius:100px;border:1px solid #d9cbb8;background:#fbf8f2;color:#1b1511;padding:10px 18px;min-height:44px;cursor:pointer}
button.primary{background:#b45f2b;border-color:#b45f2b;color:#fff}button:disabled{opacity:.45;cursor:default}
.paper{background:#fbf8f2;color:#1b1511;border-radius:18px;padding:22px;animation:in .45s ease}
.paper h2{margin:0 0 10px;font-size:26px;letter-spacing:-.02em}.paper li{margin:6px 0}.ex{font-family:Georgia,serif;font-style:italic;color:#b45f2b}
.board{background:#1f3329;border:10px solid #5b3b24;border-radius:16px;padding:20px;min-height:220px;color:#f3ead6;font-family:"Segoe Print","Comic Sans MS",cursive}
.board .step{font-size:20px;margin:8px 0;opacity:.25}.board .step.on{opacity:1}.board h2{font-family:inherit;margin:0 0 10px;color:#f3ead6}
.cap{font-family:Georgia,serif;font-style:italic;font-size:18px;min-height:2.6em;margin-top:12px;color:#f4eee4}.cap b{font-style:normal;font-family:system-ui;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#e29358;margin-right:8px}
.q{background:#fbf8f2;color:#1b1511;border-radius:16px;padding:16px;margin:10px 0}.q p{font-weight:650;margin:0 0 8px}
.opt{display:block;width:100%;text-align:left;margin:6px 0;border-radius:12px}.opt.ok{background:#dfe8d9;border-color:#4f7a5a}.opt.bad{background:#f6d9cc;border-color:#b45f2b}
.why{font-size:14px;color:#4f7a5a}.turn{margin:8px 0}.turn b{color:#e29358}textarea{width:100%;min-height:90px;border-radius:12px;padding:10px;font:inherit}
.kn{font-family:"Noto Sans Kannada","Tunga",sans-serif}.dots{display:flex;gap:6px;justify-content:center;margin-top:10px}.dots i{width:8px;height:8px;border-radius:50%;background:#6b5d50}.dots i.on{background:#e29358}
@keyframes in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;

const EXPORT_JS = `
(function(){
var D=JSON.parse(document.getElementById('lesson-data').textContent);var app=document.getElementById('app');var i=0;var playing=false;var token=0;
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e}
var VOICE={teacher:{p:1,r:.95,f:1},arjun:{p:.9,r:1.05,f:0},meera:{p:1.25,r:1,f:1}};
function pick(lang,female){var vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[];var pool=vs.filter(function(v){return v.lang.toLowerCase().indexOf(lang)===0});
var inV=pool.filter(function(v){return /in$/i.test(v.lang)});var p=inV.length?inV:pool;var g=p.filter(function(v){return female?/female|zira|aria|jenny|neerja|heera|samantha/i.test(v.name):!/female|zira|aria|jenny|neerja|heera|samantha/i.test(v.name)});return g[0]||p[0]}
function say(line,cap,done){cap.innerHTML='';var b=el('b','',D.cast[line.speaker].name);cap.appendChild(b);var s=el('span',line.lang==='kn'?'kn':'',line.text);cap.appendChild(s);
var my=++token;var fin=function(){if(my===token)done()};
if(!window.speechSynthesis){setTimeout(fin,Math.max(1600,line.text.split(' ').length*380));return}
var u=new SpeechSynthesisUtterance(line.text);var v=VOICE[line.speaker]||VOICE.teacher;var lang=line.lang==='kn'?'kn':'en';var vo=pick(lang,v.f);if(vo)u.voice=vo;u.lang=vo?vo.lang:(lang==='kn'?'kn-IN':'en-IN');u.pitch=v.p;u.rate=v.r;u.onend=fin;u.onerror=fin;speechSynthesis.speak(u)}
function render(){token++;if(window.speechSynthesis)speechSynthesis.cancel();playing=false;app.innerHTML='';var S=D.scenes[i];if(!S){app.appendChild(el('p','', 'This lesson has no saved scenes yet.'));return}
var sc=S.scene;var stage=el('section','stage');var head=el('p','eyebrow','Scene '+(i+1)+' of '+D.scenes.length+' · '+sc.type);head.style.color='#e29358';stage.appendChild(head);
var body=el('div');stage.appendChild(body);var cap=el('div','cap');var cues=[];
if(sc.type==='slide'){var p=el('div','paper');p.appendChild(el('h2','',sc.heading));var ul=el('ul');sc.bullets.forEach(function(x){ul.appendChild(el('li','',x))});p.appendChild(ul);if(sc.example)p.appendChild(el('p','ex',sc.example));body.appendChild(p)}
if(sc.type==='whiteboard'){var bd=el('div','board');bd.appendChild(el('h2','',sc.heading||S.title));sc.steps.forEach(function(st){var d=el('div','step',st.write);bd.appendChild(d);cues.push(d)});body.appendChild(bd)}
if(sc.type==='quiz'){sc.questions.forEach(function(q,qi){var box=el('div','q');box.appendChild(el('p','',(qi+1)+'. '+q.q));var why=el('div','why');q.options.forEach(function(o,oi){var bt=el('button','opt',o);bt.onclick=function(){if(box.dataset.done)return;box.dataset.done='1';bt.classList.add(oi===q.answer?'ok':'bad');box.querySelectorAll('.opt')[q.answer].classList.add('ok');why.textContent=(oi===q.answer?'Correct. ':'Not quite. ')+(q.why||'')};box.appendChild(bt)});box.appendChild(why);body.appendChild(box)})}
if(sc.type==='discussion'){var pp=el('div','paper');pp.appendChild(el('h2','',sc.prompt));sc.turns.forEach(function(t){var d=el('p','turn');d.appendChild(el('b','',t.name+': '));d.appendChild(document.createTextNode(t.line));pp.appendChild(d)});pp.appendChild(el('p','', 'Your answer (practise saying it aloud, or write it here):'));pp.appendChild(el('textarea'));body.appendChild(pp)}
stage.appendChild(cap);cap.textContent='Press Play to hear Ms. Kavya.';app.appendChild(stage);
var nav=el('div','nav');var prev=el('button','', '← Previous');prev.disabled=i===0;prev.onclick=function(){i--;render()};
var play=el('button','primary','▶ Play');var next=el('button','', 'Next →');next.disabled=i===D.scenes.length-1;next.onclick=function(){i++;render()};
play.onclick=function(){if(playing){token++;if(window.speechSynthesis)speechSynthesis.cancel();playing=false;play.textContent='▶ Play';return}playing=true;play.textContent='❚❚ Pause';var k=0;
(function step(){if(!playing)return;var ln=S.script[k++];if(!ln){playing=false;play.textContent='↻ Replay';return}if(ln.cue!=null&&cues[ln.cue])for(var c=0;c<=ln.cue;c++)cues[c].classList.add('on');say(ln,cap,step)})()};
nav.appendChild(prev);nav.appendChild(play);nav.appendChild(next);app.appendChild(nav);
var dots=el('div','dots');D.scenes.forEach(function(_,k){dots.appendChild(el('i',k===i?'on':''))});app.appendChild(dots);
if(sc.type==='whiteboard'&&!window.speechSynthesis)cues.forEach(function(c){c.classList.add('on')})}
render();
})();
`;
