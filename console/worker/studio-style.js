// Styles served inline with the authenticated Console page; no extra browser request.
const css=`
[hidden]{display:none!important}
:root{color-scheme:dark;--bg:#000;--panel:#101010;--panel2:#181818;--line:#383838;--text:#fff;--muted:#b8b8b8;--accent:#c1c1c1;--blue:#b7b7b7;--warn:#bcbcbc;--red:#acacac;--radius:7px;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-size:16px;line-height:1.45}button,select{font:inherit}button,a,select{touch-action:manipulation}a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}button{border:1px solid var(--line);background:#292929;color:var(--text);border-radius:5px;padding:9px 12px;cursor:pointer;font-size:14px}button:hover{background:#353535;border-color:#6b6b6b}button:focus-visible,a:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:3px}button:disabled{opacity:.46;cursor:not-allowed}.primary{background:#434343;color:#e0e0e0;border-color:#5f5f5f;font-weight:650}.shell{display:grid;grid-template-columns:178px minmax(0,1fr);min-height:100vh;max-width:1680px;margin:auto}.sidebar{padding:16px 10px;border-right:1px solid var(--line);position:sticky;top:0;height:100vh;background:#1c1c1c;display:flex;flex-direction:column;gap:18px}.brand{display:flex;align-items:center;gap:9px;padding:5px}.mark{width:33px;height:33px;flex:none;border-radius:6px;background:#333;color:#e2e2e2;font-weight:800;font-size:20px;text-align:center;display:grid;place-items:center;border:1px solid #4b4b4b}.brand strong{font-size:15px;letter-spacing:.1px}.small{font-size:13px;color:var(--muted)}.nav{display:flex;flex-direction:column;gap:3px}.nav button{display:flex;gap:9px;align-items:center;text-align:left;border-color:transparent;background:transparent;color:#adadad;padding:10px 9px;white-space:nowrap;font-size:14px}.nav button.active{background:#303030;color:var(--text);border-color:#454545;font-weight:650}.nav b{font-size:14px;font-weight:500;color:#8b8b8b}.nav button.active b{color:var(--accent)}.sidebar .foot{margin-top:auto;padding:7px;color:var(--muted)}main{padding:16px 20px 34px;min-width:0}.top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:13px;border-bottom:1px solid var(--line);margin-bottom:13px}.top h1{font-size:20px;font-weight:650;margin:0}.top p{font-size:13px;margin:3px 0 0;color:var(--muted)}.account{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.account select,select{background:#242424;color:var(--text);border:1px solid #424242;border-radius:5px;padding:9px 10px;font-size:14px;max-width:100%}.pill{display:inline-flex;align-items:center;gap:5px;border:1px solid #454545;border-radius:4px;padding:3px 7px;font-size:12px;font-weight:600;color:#b4b4b4;white-space:nowrap;background:#2a2a2a}.pill.good{color:var(--accent);background:#313131;border-color:#494949}.pill.warn{color:var(--warn);background:#2e2e2e;border-color:#484848}.pill.bad{color:var(--red);background:#292929;border-color:#414141}.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px}.card{border:1px solid var(--line);background:var(--panel);border-radius:var(--radius);padding:14px;min-width:0}.card h2{font-size:16px;margin:0 0 10px;font-weight:650}.span12{grid-column:span 12}.span8{grid-column:span 8}.span6{grid-column:span 6}.span4{grid-column:span 4}.hero{background:var(--panel)}.hero h2{font-size:22px;margin:0 0 6px}.metric{font-weight:700;font-size:28px;letter-spacing:-.6px;color:var(--accent);line-height:1.1;font-variant-numeric:tabular-nums}.progress{height:5px;background:#3b3b3b;border-radius:2px;overflow:hidden;margin:8px 0}.progress span{display:block;height:100%;background:var(--accent);border-radius:2px}.row{display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap}.meta{color:var(--muted);font-size:14px}.section{font-weight:650;font-size:12px;color:var(--muted);margin-bottom:5px;letter-spacing:.3px}.list{display:flex;flex-direction:column;gap:5px}.step{display:grid;grid-template-columns:36px 1fr auto;gap:10px;align-items:center;border-bottom:1px solid var(--line);padding:8px 0}.step:last-child{border-bottom:0}.num{font-family:ui-monospace,SFMono-Regular,monospace;font-size:13px;font-weight:600;color:var(--muted);padding:5px;text-align:center}.step.done .num{color:var(--accent)}.step.claimed .num{color:var(--warn)}.title{font-weight:600;word-break:break-word}.source{font-size:13px;color:var(--muted);overflow-wrap:anywhere}.task{padding:10px 0;border-bottom:1px solid var(--line);margin:0 0 4px;background:transparent}.task:last-child{border-bottom:0}.task p{margin:4px 0}.tile{padding:12px;border:1px solid var(--line);border-radius:5px;background:#242424}.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:9px}.notice{border-left:2px solid var(--warn);padding:9px 10px;background:#292929;border-radius:3px;color:#cbcbcb;margin:8px 0;font-size:14px}.ok{border-left:2px solid var(--accent);padding:9px 10px;background:#2e2e2e;border-radius:3px;color:#cecece;margin:8px 0;font-size:14px}.empty{color:var(--muted);padding:14px;text-align:center;border:1px dashed #454545;border-radius:5px}.stat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.stat{background:#242424;padding:11px;border-radius:4px;border:1px solid var(--line)}.stat strong{font-size:23px;display:block;font-variant-numeric:tabular-nums;letter-spacing:-.3px}.stat span{color:var(--muted);font-size:13px}.files{display:grid;grid-template-columns:1fr 1fr;gap:7px}.file{background:#242424;padding:10px;border:1px solid var(--line);border-radius:5px;overflow-wrap:anywhere}.banner{margin:0 0 10px}.hidden{display:none!important}.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#303030;border:1px solid #555;border-radius:6px;padding:12px 16px;z-index:20;max-width:90%;box-shadow:0 6px 30px #0009}.mono{font-family:ui-monospace,SFMono-Regular,monospace}.rule{height:1px;background:var(--line);margin:12px 0}.field{padding:8px 0}.field label{display:block;color:var(--muted);font-size:14px;margin-bottom:5px}.button-row{display:flex;gap:7px;flex-wrap:wrap}.footer{padding-top:18px;color:var(--muted);font-size:12px}.view[hidden]{display:none}
.runbar{grid-column:span 12;display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,210px);gap:16px;padding:13px 15px;border:1px solid var(--line);border-radius:var(--radius);background:#222}.runbar h2{margin:0 0 5px;font-size:21px;font-weight:650;line-height:1.25}.runmeta{display:flex;gap:8px;flex-wrap:wrap;color:var(--muted);font-size:13px}.runstats{display:flex;flex-direction:column;justify-content:center}.runstats .row{align-items:baseline}.runstats strong{font-size:24px;color:var(--accent);font-variant-numeric:tabular-nums}.nextbar{grid-column:span 12;display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;background:#262626;border:1px solid #474747;border-radius:5px;padding:9px 13px}.nextbar strong{font-size:15px;font-weight:650}.nextbar .small{color:#b3b3b3}.nextbar.alert{background:#292929;border-color:#474747}.canvas{grid-column:span 8;background:#1b1b1b;border:1px solid #424242;border-radius:var(--radius);overflow:hidden;min-width:0}.canvas-head{background:#242424;border-bottom:1px solid #3a3a3a;display:flex;justify-content:space-between;align-items:center;gap:6px;padding:9px 12px;flex-wrap:wrap}.canvas-head h2{font-size:15px;margin:0;font-weight:650}.segmented{display:inline-flex;gap:2px;background:#1a1a1a;border:1px solid #3d3d3d;border-radius:5px;padding:2px}.segmented button{padding:5px 9px;border:0;background:transparent;font-size:12px;color:#aaa}.segmented button.active{background:#383838;color:white}.graph-stage{position:relative;background-color:#141414;background-image:radial-gradient(circle,#343434 1px,transparent 1px);background-size:18px 18px;overflow:hidden;padding:22px 20px;min-height:164px}.graph-grid{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 22px;align-items:stretch;z-index:2}.wire-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;overflow:visible}.node{position:relative;display:flex;flex-direction:column;text-align:left;border:1px solid #444;border-radius:6px;padding:0;background:#282828;min-width:0;min-height:85px;box-shadow:0 4px 10px #0005;overflow:hidden}.node:hover{background:#2d2d2d}.node.selected{border-color:#c0c0c0;box-shadow:0 0 0 1px #bbbbbb,0 4px 10px #0007}.node.claimed,.node.ready{border-color:#a0a0a0}.node.blocked{border-color:#787878}.node-head{display:flex;gap:6px;align-items:center;padding:7px 8px;background:#363636;border-bottom:1px solid #444;color:#efefef;font-size:13px;font-weight:650;line-height:1.25;min-height:33px}.node.done .node-head{background:#383838;border-color:#4b4b4b}.node.claimed .node-head,.node.ready .node-head{background:#363636;border-color:#515151}.node.blocked .node-head{background:#323232}.node-num{font-family:ui-monospace,SFMono-Regular,monospace;color:#b7b7b7;font-size:11px;flex:none}.node-name{min-width:0;overflow-wrap:anywhere}.node-body{padding:9px 9px 10px;display:flex;flex-direction:column;gap:4px;flex:1;justify-content:center}.node-agent{font-size:13px;font-weight:600;color:#d1d1d1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.node-status{display:flex;align-items:center;gap:6px;color:#aaa;font-size:12px}.dot{width:7px;height:7px;border-radius:50%;background:#797979;flex:none}.done .dot{background:var(--accent)}.claimed .dot,.ready .dot{background:var(--warn)}.blocked .dot{background:var(--red)}.node-note{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.canvas-foot{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid #3c3c3c;background:#1d1d1d;padding:8px 12px;font-size:12px;color:var(--muted)}.legend{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.legend span{display:flex;gap:4px;align-items:center}.legend .dot.done{background:var(--accent)}.legend .dot.claimed{background:var(--warn)}.legend .dot.blocked{background:var(--red)}.inspector{grid-column:span 4;display:flex;flex-direction:column;gap:10px}.inspect-panel{border:1px solid var(--line);border-radius:var(--radius);background:#222;overflow:hidden}.inspect-head{padding:9px 12px;background:#2b2b2b;border-bottom:1px solid var(--line);font-size:14px;font-weight:650}.inspect-content{padding:12px}.inspect-content .row{margin:7px 0}.inspect-content h3{font-size:19px;margin:3px 0 6px}.inspect-content p{margin:7px 0}.details{border-top:1px solid var(--line);padding-top:9px;margin-top:9px}.details summary{font-size:14px;color:#c9c9c9;cursor:pointer;padding:4px 0}.inspect-note{overflow-wrap:anywhere}.mobile-back{display:none}.inspector .task:last-child{margin-bottom:0}.flowlist{padding:9px 14px}.flowlist button{background:none;width:100%;text-align:left;border:none;border-bottom:1px solid #333;border-radius:0;padding:8px 2px;display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:8px;align-items:center}.flowlist button.selected{background:#383838}.flowlist button:last-child{border-bottom:0}
@media(max-width:1100px){.shell{grid-template-columns:158px minmax(0,1fr)}main{padding:13px}.canvas{grid-column:span 12}.inspector{grid-column:span 12;display:grid;grid-template-columns:1fr 1fr;scroll-margin-top:100px}.mobile-back{display:inline-block;padding:4px 7px;font-size:12px}.span8,.span4{grid-column:span 12}}@media(max-width:720px){.shell{display:block}.sidebar{height:auto;position:sticky;top:0;padding:7px 10px;z-index:8;background:#1c1c1c;border-right:0;border-bottom:1px solid var(--line);gap:5px}.brand{padding:2px 2px;gap:7px}.brand strong{font-size:15px}.mark{width:28px;height:28px;font-size:17px}.sidebar .small,.sidebar .foot{display:none}.nav{flex-direction:row;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;gap:4px}.nav button{white-space:nowrap;font-size:13px;padding:7px 10px;border-radius:4px}.nav b{display:none}main{padding:10px 8px 45px}.top{margin-bottom:10px;padding-bottom:9px;gap:8px}.top h1{font-size:17px}.top p{font-size:12px}.account{width:100%}.account select{flex:1;min-width:0}.account button{font-size:13px}.grid{gap:9px}.card{padding:12px;border-radius:6px}.runbar{padding:12px;grid-template-columns:minmax(0,1fr) 94px;gap:10px}.runbar h2{font-size:17px}.runmeta{font-size:12px;gap:5px}.runstats strong{font-size:22px}.runstats .meta{font-size:12px}.nextbar{padding:9px 10px}.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.span6{grid-column:span 12}.files,.tiles,.inspector{grid-template-columns:1fr}.graph-stage{padding:16px 13px}.graph-grid{gap:20px 18px}.node{min-height:80px}.node-head{font-size:13px;padding:7px 7px;gap:5px}.node-body{padding:7px 8px}.node-agent{font-size:13px}.node-status{font-size:12px}.canvas-foot{font-size:12px}.legend{gap:8px}.canvas-head{padding:8px 10px}.footer{font-size:12px}}
.brand-logo{object-fit:contain;flex-shrink:0;width:34px;height:38px}.brand{gap:10px}.live-strip{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font:11px ui-monospace,SFMono-Regular,Consolas,monospace;color:#a3a3a3;margin-top:7px}.live-strip>span{padding:4px 6px;background:#191919;border:1px solid #333;border-radius:4px;white-space:nowrap}.live-dot:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;background:#facc15;box-shadow:none}.live-dot.good:before{background:#22c55e}.live-dot.warm:before{background:#facc15}.live-dot.bad:before{background:#ef4444}.stale-text{color:#d1d1d1!important}.assignment-flow{display:grid;gap:12px;margin:20px 0}.assignment-flow .field{margin:0}.assignment-flow select{width:100%;min-height:42px}.assignment-review{padding:14px;background:#191919;border:1px solid #3b3b3b;border-radius:5px;margin:14px 0}.assignment-review .row+.row{margin-top:8px}.assignment-review strong{color:#d1d1d1}.nav button.active{border-color:#555}.progress{margin-block:5px}@media(max-width:720px){.brand-logo{width:27px;height:30px}.live-strip{gap:4px;font-size:10px}.live-strip>span{padding:3px 4px}.account button{min-width:fit-content}.account{flex-wrap:wrap}.assignment-flow .field select{font-size:15px}}
.cf-head{border-left:3px solid #bdbdbd}.cf-actions{display:flex;align-items:center;justify-content:flex-end;gap:7px;flex-wrap:wrap}.cf-metrics,.quota-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.cf-metrics .stat{border:1px solid #3c3c3c;padding:14px;border-radius:6px;background:#191919}.cf-metrics .stat strong{font-size:25px;color:#d6d6d6;font-variant-numeric:tabular-nums}.quota-item{padding:14px;border:1px solid #393939;border-radius:6px;background:#191919;min-width:0}.quota-item strong{font-size:14px}.quota-rate{font:12px ui-monospace,monospace;color:#bdbdbd}.quota-value{font-size:24px;font-weight:650;margin:11px 0;overflow-wrap:anywhere}.quota-value span{font-size:12px;font-weight:400;color:#9b9b9b}.quota-track{height:5px;border-radius:5px;background:#343434;overflow:hidden}.quota-track i{display:block;height:100%;border-radius:5px}.cf-chart{display:flex;gap:12px;align-items:end;min-height:175px;overflow-x:auto;padding:10px 4px 8px;border-bottom:1px solid #464646}.chart-col{display:grid;grid-template-rows:20px 115px 22px;text-align:center;gap:4px;min-width:44px;flex:1;font-size:12px;color:#b7b7b7}.chart-bar{display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid #414141}.chart-bar i{display:block;width:60%;max-width:30px;border-radius:4px 4px 0 0;background:linear-gradient(#dadada,#818181)}.chart-val{color:#cacaca;font-weight:650}.resource-note{display:block;padding:10px 12px;border:1px solid #484848;border-radius:6px;background:#191919;color:#bdbdbd;font-size:12px;line-height:1.6}.resource-note strong{color:#eee}.resource-bars{display:flex;width:100%;height:100%;align-items:flex-end;justify-content:center;gap:3px}.resource-bars i{width:32%;max-width:16px;background:#a3a3a3}.resource-bars i.p99{background:#b2b2b2}.resource-bars .missing{font-size:10px;color:#aaa;align-self:center}.hardware-profile{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px}.hardware-profile>div{padding:14px;border:1px solid #484848;border-radius:6px;background:#191919;min-width:0}.hardware-profile strong{display:block;font-size:14px;color:#eee}.hardware-profile span{display:block;color:#bdbdbd;font-size:12px;margin-top:6px}.performance-layout{display:grid;grid-template-columns:minmax(170px,220px) minmax(0,1fr);gap:16px;min-width:0}.performance-list{display:grid;align-content:start;gap:8px}.performance-item{padding:11px 12px;border:1px solid #454545;border-left:3px solid var(--metric,#8c8c8c);border-radius:5px;background:#191919;min-width:0}.performance-item small{display:block;color:#b5b5b5;line-height:1.45}.performance-item strong{display:block;margin:3px 0;font-size:19px;overflow-wrap:anywhere;color:#f4f4f4}.performance-charts{display:grid;gap:16px;min-width:0}.performance-plot{min-width:0;padding:10px 10px 7px;border:1px solid #424242;background:#171717;border-radius:5px}.performance-plot h3{font-size:15px;margin:3px 0 4px;color:#f1f1f1}.performance-plot svg{width:100%;height:auto;display:block;min-height:128px}.performance-plot .plot-grid{stroke:#404040;stroke-width:1;vector-effect:non-scaling-stroke}.performance-plot .plot-trace{fill:none;stroke-width:1.8;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}.performance-plot .plot-label{fill:#bcbcbc;font:11px ui-monospace,SFMono-Regular,monospace}.performance-legend{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:#d3d3d3}.performance-legend i{display:inline-block;width:14px;height:3px;vertical-align:middle;margin-right:5px;background:var(--series)}.performance-plot details{font-size:12px;color:#c6c6c6;margin-top:8px}.performance-plot summary{cursor:pointer;padding:6px 0}.performance-plot td,.performance-plot th{white-space:nowrap}.performance-plot .small{margin:6px 0 0}.performance-item:focus-visible,.performance-plot summary:focus-visible{outline:2px solid #d5d5d5;outline-offset:3px}@media(max-width:760px){.performance-layout{grid-template-columns:1fr}.performance-list{grid-template-columns:repeat(2,minmax(0,1fr))}.performance-item strong{font-size:17px}.performance-plot .plot-label{font-size:12px}.performance-plot{padding:8px}}@media(max-width:360px){.performance-list{grid-template-columns:1fr}}.quota-track.unknown{border:1px dashed #6a6a6a;background:transparent}.infra-table{overflow-x:auto}.infra-table table{border-collapse:collapse;min-width:690px;width:100%;font-size:13px}.infra-table th,.infra-table td{text-align:left;padding:10px 9px;border-bottom:1px solid #393939;white-space:nowrap}.infra-table th{color:#aaa;font-weight:550}.infra-table td{font-variant-numeric:tabular-nums}.cf-link{border:1px solid #434343;background:#222222;padding:7px 10px;border-radius:5px;color:#cdcdcd;font-size:13px}.source-links{display:flex;flex-wrap:wrap;gap:12px;font-size:13px}@media(max-width:880px){.cf-metrics,.quota-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.cf-actions{justify-content:flex-start}}@media(max-width:360px){.cf-metrics,.quota-grid{grid-template-columns:1fr}}
/* Release 41 owner tools */
.sidebar .nav{overflow-y:auto;min-height:0}.sidebar .foot{flex-shrink:0}.sidebar .nav button{min-height:38px}
#lock-mobile{display:none}.desk-nav{display:flex;flex-wrap:wrap;gap:7px;margin:14px 0}.desk-nav button,.draft-graph button{min-height:42px}.desk-nav button.active,.draft-graph button.active{background:#3e3e3e;color:#e3e3e3;border-color:#7e7e7e}
.draft-fields{display:grid;gap:8px;margin:12px 0}.draft-fields label{color:#bdbdbd;font-size:14px}.draft-fields textarea,.draft-fields input,.draft-fields select{width:100%;min-width:0;box-sizing:border-box;background:#181818;border:1px solid #515151;color:var(--text);border-radius:5px;padding:10px;font:inherit;font-size:16px;line-height:1.4}.draft-fields textarea:focus,.draft-fields input:focus{outline:2px solid var(--accent);outline-offset:1px}
.draft-entry{border:1px solid #3e3e3e;background:#242424;border-radius:5px;margin:8px 0;padding:12px}.draft-entry:last-child{border-bottom:1px solid #3e3e3e}.draft-value{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0;color:#ddd}.draft-graph{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.draft-graph button{display:grid;gap:5px;text-align:left;min-width:0;overflow-wrap:anywhere}.check-row{display:flex;gap:8px;align-items:center;min-height:40px;border-bottom:1px solid #383838}.check-row input{width:20px;height:20px}.story-visual{min-height:100px;padding:16px;background:#1b1b1b;color:#e3e3e3;border:1px solid #494949;border-radius:4px;white-space:pre-wrap;overflow-wrap:anywhere}
.draft-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.draft-columns .draft-entry{margin:0}.agent-lanes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.agent-lane{padding:12px;background:#242424;border:1px solid #444;border-radius:5px;min-width:0}.agent-lane .task p{overflow-wrap:anywhere}.review-video,.review-placeholder{width:100%;max-height:65vh;background:#111;border:1px solid #444;border-radius:8px;display:block}.review-placeholder{padding:40px 16px;color:#aaa;text-align:center}.local-file{margin:12px 0;display:grid;gap:6px;overflow-wrap:anywhere}.local-file input{max-width:100%;font-size:14px}.node.skipped{border-style:dashed;opacity:.8}.node.skipped .node-head{background:#2d2d2d}.node.skipped .dot{background:#a5a5a5}
@media(max-width:1024px){.agent-lanes{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:720px){.sidebar .nav{overflow-x:auto;overflow-y:hidden;min-height:0}.sidebar .nav button{min-height:38px}.draft-graph{grid-template-columns:repeat(2,minmax(0,1fr))}.agent-lanes,.draft-columns{grid-template-columns:1fr}#lock-mobile{display:inline-flex}.button-row button,.draft-fields button{min-height:42px}.review-placeholder{padding:20px 10px}}


/* Console modules: neutral node panels on a compact workspace canvas. */
.console-home{min-height:100dvh;background:#151515;color:#ededed;padding:0 max(18px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left))}
.console-wrap{max-width:1100px;margin:0 auto;padding-top:16px}
.console-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;background:#262626;border:1px solid #3b3b3b;border-radius:7px 7px 0 0}
.console-brand{display:flex;align-items:center;gap:9px;min-width:0}.console-brand img{width:32px;height:32px;flex:none;border-radius:6px}.console-brand strong{display:block;font-size:16px;font-weight:650;letter-spacing:-.015em;line-height:1.2;color:#efefef}.console-top button{min-height:40px;flex:none;background:#313131;border-color:#505050;border-radius:5px;padding:7px 13px}
.console-content{min-height:calc(100dvh - 146px);padding:24px;background-color:#191919;background-image:radial-gradient(circle,#393939 1px,transparent 1px);background-size:20px 20px;border:1px solid #3b3b3b;border-top:0;border-radius:0 0 7px 7px}
.console-module-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px;padding:8px 10px;background:#242424;border:1px solid #3e3e3e;border-radius:5px}.console-module-head h1{margin:0;color:#f0f0f0;font-size:18px;font-weight:650;line-height:1.2}.console-count{font:12px ui-monospace,SFMono-Regular,monospace;color:#b5b5b5;white-space:nowrap}
.console-module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;align-items:stretch}
.console-module-card{display:flex;min-width:0;width:100%;min-height:170px;flex-direction:column;gap:0;text-align:left;padding:0;background:#282828;border:1px solid #555;border-radius:7px;color:#eeeeee;box-shadow:0 4px 12px #0004;overflow:hidden;cursor:pointer;text-decoration:none;transition:border-color .15s,background .15s}
.console-module-card:hover{border-color:#929292;background:#2d2d2d;text-decoration:none}.console-module-card:focus-visible{outline:2px solid #d0d0d0;outline-offset:3px}.console-module-card:active{background:#333}.console-module-card:disabled{opacity:.55;cursor:wait}
.console-module-card .module-title{min-width:0;display:flex;align-items:center;gap:10px;padding:11px 13px;background:#393939;border-bottom:1px solid #505050;font-size:15px;font-weight:650;line-height:1.35}.module-title strong{overflow-wrap:anywhere}.module-port{width:9px;height:9px;flex:none;border:1px solid #8b8b8b;border-radius:50%;background:#a0a0a0;box-shadow:0 0 0 2px #272727}.console-module-card.public .module-port{background:#bcbcbc}.module-type{font:10px ui-monospace,SFMono-Regular,monospace;letter-spacing:.045em;text-transform:uppercase;color:#c0c0c0;margin-left:auto;white-space:nowrap}
.module-body{display:flex;align-items:center;justify-content:center;gap:12px;padding:15px 13px;flex:1;min-width:0}.module-icon{width:45px;height:45px;flex:0 0 45px;display:grid;place-items:center;border:1px solid #494949;background:#202020;border-radius:6px;color:#ededed}.module-icon img{width:29px;height:34px;object-fit:contain}.module-icon .gng-bow{width:35px;height:35px;object-fit:contain}.module-description{display:block;font-size:13px;line-height:1.5;color:#cbcbcb;overflow-wrap:anywhere}
.module-action{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 13px;background:#222;border-top:1px solid #444;min-height:42px;color:#e6e6e6;font-size:13px;font-weight:600}.module-action span:last-child{font-size:17px;line-height:1;color:#bdbdbd}.console-footer{padding:10px 14px;background:#262626;border:1px solid #3b3b3b;border-radius:0 0 7px 7px;color:#b4b4b4;font-size:12px}
/* The workflow module retains its full graph, tools, state and responsive
   navigation; align its containing panels with the module canvas. */
#workflow-shell{background:#191919}.workflow-app-brand{display:flex;flex-direction:column;gap:8px}.console-back{width:100%;display:flex;align-items:center;gap:7px;justify-content:flex-start;border:1px solid #4a4a4a;background:#2a2a2a;white-space:nowrap;color:#dedede;min-height:40px}.console-back .back-arrow{font-size:17px;line-height:1}.console-back:hover{background:#363636}.sidebar{background:#222;gap:12px}.sidebar .brand{padding:4px 2px}.nav button{border-radius:4px}.nav button.active{background:#353535;border-color:#555}.top{border-bottom-color:#444}.card,.inspect-panel,.canvas{border-radius:6px;box-shadow:none}
@media(max-width:720px){.console-home{padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right));padding-bottom:max(12px,env(safe-area-inset-bottom))}.console-wrap{padding-top:10px}.console-top{padding:10px 11px}.console-brand{gap:8px}.console-brand img{width:30px;height:30px}.console-brand strong{font-size:15px}.console-top button{min-height:42px;font-size:13px}.console-content{min-height:calc(100dvh - 135px);padding:14px}.console-module-grid{grid-template-columns:1fr;gap:12px}.console-module-card{min-height:146px}.console-module-head{margin-bottom:12px}.module-body{padding:12px}.module-action{min-height:44px}.console-back{width:auto;min-height:38px;font-size:12px;flex-shrink:0;padding:5px 9px}.workflow-app-brand{flex-direction:row;align-items:center;justify-content:space-between;gap:8px}.workflow-app-brand .brand{min-width:0}.workflow-app-brand .brand strong{font-size:14px;white-space:normal}.sidebar{gap:5px}}
@media(max-width:340px){.console-content{padding:10px}.console-module-card .module-title{gap:7px;padding-inline:10px}.module-type{font-size:9px}.module-body{gap:9px;padding-inline:10px}.module-description{font-size:12px}}

/* Infrastructure control panel: compact, coherent, existing views and access. */
#workflow-shell{--bg:#000;--panel:#101010;--panel2:#181818;--line:#3f3f3f;--text:#fff;--muted:#b8b8b8;--blue:#c7c7c7;--accent:#c2c2c2;--warn:#c1c1c1;--red:#b0b0b0;--radius:8px;background:var(--bg);color:var(--text);font-size:14px;line-height:1.45;max-width:none;grid-template-columns:216px minmax(0,1fr)}
#workflow-shell button,#workflow-shell select,#workflow-shell input,#workflow-shell textarea{font-family:inherit}
#workflow-shell button{border-color:#4f4f4f;background:#313131;color:var(--text);border-radius:6px;padding:8px 11px;min-height:34px;font-size:13px}
#workflow-shell button:hover{background:#444444;border-color:#787878}
#workflow-shell :is(button,a,select,input,textarea,summary):focus-visible{outline:2px solid #bfbfbf;outline-offset:3px}
#workflow-shell :is(select,input,textarea){border-color:#545454;background:#1f1f1f;color:var(--text);border-radius:6px}
#workflow-shell button:disabled{opacity:.5;cursor:not-allowed}
#workflow-shell .primary{background:#454545;border-color:#777777;color:#dddddd;font-weight:650}#workflow-shell .primary:hover{background:#666666;border-color:#9b9b9b}
#workflow-shell .sidebar{background:#1d1d1d;border-right:1px solid #373737;padding:13px 10px;gap:14px;height:100dvh;z-index:12}
#workflow-shell .workflow-app-brand{gap:10px}
#workflow-shell .brand{padding:5px 4px;gap:9px}
#workflow-shell .brand strong{font-size:14px;letter-spacing:0;color:#f2f2f2}
#workflow-shell .brand .small{color:#a1a1a1;font-size:11px}
#workflow-shell .brand-logo{width:30px;height:33px}
#workflow-shell .console-back{width:100%;background:#282828;border-color:#434343;min-height:36px}
#workflow-shell .section-menu-toggle{display:none}
#workflow-shell .nav{display:flex;flex-direction:column;gap:12px;overflow-y:auto;overscroll-behavior:contain}
#workflow-shell .nav-group{display:grid;gap:3px;min-width:0}
#workflow-shell .nav-label{margin:0;padding:3px 9px;color:#9f9f9f;font-size:10px;font-weight:700;letter-spacing:.095em;text-transform:uppercase}
#workflow-shell .nav button{display:flex;width:100%;gap:9px;align-items:center;min-height:35px;text-align:left;padding:7px 9px;border-color:transparent;color:#c4c4c4;background:transparent;white-space:normal}
#workflow-shell .nav button:hover{background:#323232;color:#f4f4f4}
#workflow-shell .nav button.active{background:#373737;border-color:#616161;color:#f2f2f2;font-weight:650;box-shadow:inset 3px 0 #b5b5b5}
#workflow-shell .nav b{display:block;flex:0 0 17px;text-align:center;color:#989898}
#workflow-shell .nav button.active b{color:#c4c4c4}
#workflow-shell .sidebar .foot{padding:9px 5px 3px;border-top:1px solid #404040;font-size:11px}
#workflow-shell .sidebar .foot p{margin:7px 0;color:#b6b6b6}
#workflow-shell main{padding:16px 18px 28px;min-width:0}
#workflow-shell .top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;border-bottom:1px solid var(--line);padding:2px 0 12px;margin:0 0 14px}
#workflow-shell .header-kicker{color:#a7a7a7;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
#workflow-shell .top h1{font-size:21px;line-height:1.25;margin:3px 0 2px;letter-spacing:-.025em;font-weight:650}
#workflow-shell .top p{margin:3px 0;color:var(--muted);font-size:12px}
#workflow-shell .account{display:flex;align-items:center;justify-content:flex-end;gap:7px;flex-wrap:wrap;min-width:0;max-width:100%}
#workflow-shell .account select{min-width:0;max-width:220px;font-size:13px}
#workflow-shell .account #refresh{background:#4d4d4d;border-color:#757575;color:#f5f5f5;font-weight:650}
#workflow-shell .live-strip{gap:6px;margin-top:6px;font-size:11px}
#workflow-shell .live-strip>span{padding:3px 6px;background:#222222;border-color:#434343;color:#c3c3c3}
#workflow-shell .grid{gap:10px}
#workflow-shell :is(.card,.runbar,.canvas,.inspect-panel){background:var(--panel);border-color:var(--line);box-shadow:none;border-radius:var(--radius)}
#workflow-shell .card{padding:12px}
#workflow-shell .card h2{font-size:15px;margin:0 0 9px;color:#f2f2f2;line-height:1.35;letter-spacing:-.01em}
#workflow-shell .card p{margin-block:6px;overflow-wrap:anywhere}
#workflow-shell :is(.meta,.small,.source){color:var(--muted);font-size:12px;line-height:1.45}
#workflow-shell .section{font-size:11px;color:#b8b8b8}
#workflow-shell .runbar{padding:12px 14px;gap:12px}
#workflow-shell .runbar h2{font-size:20px;letter-spacing:-.015em}
#workflow-shell .runstats strong,#workflow-shell .metric{color:#cbcbcb}
#workflow-shell .runmeta{color:var(--muted);font-size:12px}
#workflow-shell .nextbar{padding:10px 12px;background:#2c2c2c;border-color:#585858}
#workflow-shell .nextbar.alert{background:#2e2e2e;border-color:#666666}
#workflow-shell :is(.stat,.quota-item,.performance-item,.hardware-profile>div,.tile,.file){min-width:0;padding:11px;background:#202020;border-color:#484848;border-radius:6px}
#workflow-shell .stat strong,#workflow-shell .cf-metrics .stat strong,#workflow-shell .quota-value{font-size:22px;color:#eeeeee;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;letter-spacing:-.025em;line-height:1.2}
#workflow-shell .stat span{font-size:12px;color:#b6b6b6;overflow-wrap:anywhere}
#workflow-shell .quota-value{margin:9px 0}
#workflow-shell .quota-rate,#workflow-shell .quota-value span{color:#c2c2c2}
#workflow-shell .quota-track{background:#444444}
#workflow-shell .quota-track.unknown{background:transparent}
#workflow-shell .cf-head{border-left:3px solid #a3a3a3}
#workflow-shell .cf-metrics,#workflow-shell .quota-grid{gap:8px}
#workflow-shell .performance-layout{gap:12px}
#workflow-shell .performance-list{gap:7px}
#workflow-shell .performance-item strong{font-size:19px;color:#eeeeee}
#workflow-shell .performance-item small{color:#b6b6b6}
#workflow-shell .performance-charts{gap:12px}
#workflow-shell .performance-plot{background:#1c1c1c;border-color:#4f4f4f;padding:10px}
#workflow-shell .performance-plot .plot-grid{stroke:#424242}
#workflow-shell .performance-plot .plot-label{fill:#c0c0c0}
#workflow-shell .performance-plot summary{min-height:34px;padding:8px 0}
#workflow-shell .infra-table{max-width:100%;border:1px solid #424242;border-radius:6px;overflow-x:auto;overscroll-behavior-x:contain}
#workflow-shell .infra-table table{min-width:460px;width:100%;font-size:12px}
#workflow-shell .infra-table th{position:sticky;top:0;background:#313131;color:#d6d6d6;font-weight:650}
#workflow-shell .infra-table :is(th,td){padding:8px 10px;border-bottom-color:#444444}
#workflow-shell .infra-table tbody tr:nth-child(2n){background:#222222}
#workflow-shell .cf-link{background:#343434;border-color:#616161;color:#d9d9d9}
#workflow-shell .task{border-bottom-color:#434343;margin:0;padding:9px 0}
#workflow-shell .notice{background:#2d2d2d;border-left-color:#c1c1c1;color:#d5d5d5}
#workflow-shell .empty{background:#202020;border-color:#505050;color:#bbbbbb}
#workflow-shell .pill{border-color:#5f5f5f;background:#303030;color:#cecece}
#workflow-shell .pill.good{color:#d0d0d0;background:#373737;border-color:#616161}
#workflow-shell .pill.warn{color:#d0d0d0;background:#3c3c3c;border-color:#5d5d5d}
#workflow-shell .pill.bad{color:#cecece;background:#323232;border-color:#5a5a5a}
#workflow-shell .canvas-head,#workflow-shell .inspect-head{background:#303030;border-color:#505050}
#workflow-shell .graph-stage{background-color:#191919;background-image:radial-gradient(circle,#434343 1px,transparent 1px)}
#workflow-shell .canvas-foot{background:#202020;border-color:#444444;color:#bcbcbc}
#workflow-shell .node{background:#323232;border-color:#5d5d5d;box-shadow:0 3px 7px #0003;min-height:78px;padding:0}
#workflow-shell .node-head{background:#424242;border-color:#5a5a5a}
#workflow-shell .node.done{border-color:#636363}#workflow-shell .node.claimed,#workflow-shell .node.ready{border-color:#6f6f6f}#workflow-shell .node.blocked{border-color:#636363}
#workflow-shell .node.done .node-head{background:#3e3e3e;border-color:#606060}
#workflow-shell .node.claimed .node-head,#workflow-shell .node.ready .node-head{background:#3c3c3c;border-color:#636363}
#workflow-shell .node.blocked .node-head{background:#353535;border-color:#616161}
#workflow-shell .node.selected{border-color:#b1b1b1;box-shadow:0 0 0 1px #b1b1b1}
#workflow-shell .node :is(.node-status,.node-note){color:#bcbcbc}
#workflow-shell .segmented{background:#212121;border-color:#525252}
#workflow-shell .segmented button{color:#b2b2b2;background:transparent;border:0;min-height:30px;padding:5px 8px}
#workflow-shell .segmented button.active{color:#f1f1f1;background:#494949}
#workflow-shell .footer{color:#a6a6a6;font-size:11px;padding-top:12px}
#workflow-shell .section-menu-toggle{display:none}
@media(max-width:1100px){#workflow-shell{grid-template-columns:190px minmax(0,1fr)}#workflow-shell main{padding:13px}}
@media(max-width:860px){
 #workflow-shell{display:block}
 #workflow-shell .sidebar{position:sticky;top:0;height:auto;padding:7px max(10px,env(safe-area-inset-right)) 7px max(10px,env(safe-area-inset-left));border-right:0;border-bottom:1px solid #444444;gap:4px}
 #workflow-shell .workflow-app-brand{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:6px}
 #workflow-shell .brand{padding:0;min-width:0;gap:7px}
 #workflow-shell .brand-logo{width:26px;height:29px}
 #workflow-shell .brand strong{font-size:13px;line-height:1.2;overflow-wrap:anywhere}
 #workflow-shell .brand .small{display:none}
 #workflow-shell .console-back{width:auto;min-height:44px;padding:6px 9px;justify-content:center}
 #workflow-shell .section-menu-toggle{display:inline-flex;min-height:44px;align-items:center;gap:5px;justify-content:center}
 #workflow-shell .nav{display:none;flex-direction:column;gap:8px;max-height:min(52dvh,390px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:5px 2px 8px}
 #workflow-shell .sidebar[data-menu-open="true"] .nav{display:flex}
 #workflow-shell .nav button{min-height:44px;white-space:normal;padding:8px 10px;font-size:14px}
 #workflow-shell .nav-label{padding-top:5px}
 #workflow-shell .sidebar .foot{display:none}
 #workflow-shell main{padding:11px max(9px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(9px,env(safe-area-inset-left))}
 #workflow-shell .top{display:grid;grid-template-columns:1fr;gap:8px;padding-bottom:10px;margin-bottom:10px}
 #workflow-shell .top h1{font-size:19px}
 #workflow-shell .header-kicker{font-size:10px}
 #workflow-shell .account{justify-content:flex-start;width:100%;gap:6px}
 #workflow-shell .account select{flex:1 1 130px;min-width:0;max-width:100%;font-size:16px}
 #workflow-shell .account #runSelect{flex:1 1 100%}
 #workflow-shell :is(button,select){min-height:44px}
 #workflow-shell :is(input,textarea){font-size:16px}
 #workflow-shell .nav button,#workflow-shell .flowlist button,#workflow-shell .segmented button{min-height:44px}
 #workflow-shell #lock-mobile{display:inline-flex;align-items:center}
 #workflow-shell .live-strip #liveClock{display:none}
 #workflow-shell .live-strip{gap:4px;font-size:10px}
 #workflow-shell .live-strip>span{padding:4px 5px}
 #workflow-shell .grid{gap:8px}
 #workflow-shell .card{padding:10px}
 #workflow-shell .span6{grid-column:span 12}
 #workflow-shell .cf-metrics,#workflow-shell .quota-grid,#workflow-shell .stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 #workflow-shell :is(.stat,.quota-item,.performance-item){padding:9px}
 #workflow-shell .stat strong,#workflow-shell .cf-metrics .stat strong,#workflow-shell .quota-value{font-size:clamp(16px,4vw,21px)}
 #workflow-shell .performance-item strong{font-size:16px}
 #workflow-shell .performance-layout{grid-template-columns:1fr;gap:10px}
 #workflow-shell .performance-list{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 #workflow-shell .performance-plot{padding:8px}
 #workflow-shell .cf-actions{justify-content:flex-start}
 #workflow-shell .runbar{grid-template-columns:minmax(0,1fr);gap:8px;padding:11px}
 #workflow-shell .runbar h2{font-size:17px}
 #workflow-shell .runstats{display:block}
 #workflow-shell .graph-stage{padding:16px 10px}
 #workflow-shell .graph-grid{gap:18px 12px}
 #workflow-shell .node{min-height:78px;padding:0}
 #workflow-shell .infra-table table{min-width:460px}
 #workflow-shell .infra-table :is(th,td){padding:8px}
}
@media(max-width:360px){
 #workflow-shell .workflow-app-brand{grid-template-columns:minmax(0,1fr) auto auto}
 #workflow-shell .console-back,#workflow-shell .section-menu-toggle{font-size:12px;padding-inline:7px}
 #workflow-shell .brand-logo{width:23px;height:25px}
 #workflow-shell .brand strong{font-size:12px}
 #workflow-shell .graph-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 #workflow-shell .performance-item small,#workflow-shell .stat span{font-size:11px}
 #workflow-shell .performance-plot svg{min-height:112px}
}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}

/* OLED monochrome: status is conveyed by labels, pattern, and border style. */
.console-home,#workflow-shell{background:#000;color:#fff}
.console-content{background-color:#080808;background-image:radial-gradient(circle,#303030 1px,transparent 1px)}
#workflow-shell .sidebar{background:#070707}
#workflow-shell .nav button.active{background:#242424;border-color:#888;color:#fff;box-shadow:inset 3px 0 #fff}
#workflow-shell .nav button.active b{color:#fff}
#workflow-shell .primary,#workflow-shell .account #refresh{background:#f0f0f0;color:#080808;border-color:#fff}
#workflow-shell .primary:hover,#workflow-shell .account #refresh:hover{background:#fff;color:#080808}
#workflow-shell .pill{background:#171717;color:#eee;border-color:#888}
#workflow-shell .pill.good{background:#292929;color:#fff;border-style:solid;border-color:#bbb}
#workflow-shell .pill.warn{background:#191919;color:#fff;border-style:dashed;border-color:#aaa}
#workflow-shell .pill.bad{background:#101010;color:#fff;border-style:double;border-width:3px;border-color:#ddd}
#workflow-shell .node.done{border-color:#aaa}
#workflow-shell .node.claimed,#workflow-shell .node.ready{border-color:#999;border-style:dashed}
#workflow-shell .node.blocked{border-color:#ddd;border-style:double;border-width:3px}
#workflow-shell .node.selected{outline:2px solid #fff;outline-offset:2px}
#workflow-shell :is(button,a,select,input,textarea,summary):focus-visible,.console-module-card:focus-visible{outline:2px solid #fff;outline-offset:3px}
#workflow-shell .performance-legend i{height:0;width:22px;background:none;border-top:3px solid var(--series);border-radius:0}
#workflow-shell .performance-legend i[data-dash="true"]{border-top-style:dashed}
#workflow-shell .performance-plot .plot-trace{stroke-width:2.5}
`;

export {css};
