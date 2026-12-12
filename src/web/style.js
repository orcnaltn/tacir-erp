'use strict';
// The whole look of the web screen, in one string. No build step, no framework, no remote fonts.

module.exports = `
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font:14px/1.45 "Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif;color:#1f2a2e;background:#f5f2ea}
a{color:#0b6b63;text-decoration:none}
a:hover{text-decoration:underline}
.shell{display:flex;min-height:100vh}
.side{width:216px;flex:none;background:#14312f;color:#d7e4df;padding:22px 0}
.brand{padding:0 22px 20px;font-size:19px;font-weight:700;color:#fff;letter-spacing:.2px}
.brand small{display:block;font-size:11px;font-weight:400;color:#8fb0a8;letter-spacing:.3px;margin-top:2px}
.side a{display:block;padding:10px 22px;color:#d7e4df;border-left:3px solid transparent;font-size:14px}
.side a:hover{background:#1b403d;text-decoration:none}
.side a.on{background:#1f4b47;border-left-color:#f2b84b;color:#fff;font-weight:600}
.side .count{float:right;background:#2a5a55;color:#d7e4df;border-radius:9px;padding:0 7px;font-size:11px;line-height:18px}
.side .later{padding:18px 22px 6px;font-size:10.5px;text-transform:uppercase;letter-spacing:.8px;color:#7fa39b}
.side .soon{padding:6px 22px;color:#7fa39b;font-size:13px}
.side .foot{padding:24px 22px 0;font-size:11px;color:#7fa39b}
.main{flex:1;min-width:0;padding:0 28px 40px}
.top{display:flex;align-items:center;justify-content:space-between;padding:16px 0;border-bottom:1px solid #e1dccf;margin-bottom:22px}
.top h1{margin:0;font-size:21px;font-weight:700}
.top .sub{color:#6b7a7d;font-size:13px;margin-top:2px}
.strip{font-size:12px;color:#4d5c5f;text-align:right}
.strip b{color:#1f2a2e}
.strip .pill{display:inline-block;background:#fff;border:1px solid #e1dccf;border-radius:12px;padding:2px 10px;margin-left:6px}
.card{background:#fff;border:1px solid #e1dccf;border-radius:10px;padding:16px 18px;margin-bottom:18px}
.card h2{margin:0 0 12px;font-size:13px;text-transform:uppercase;letter-spacing:.7px;color:#5b6a6d}
.row{display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap}
.field{display:flex;flex-direction:column;gap:4px}
.field.grow{flex:1;min-width:220px}
label,.lab{font-size:11px;text-transform:uppercase;letter-spacing:.6px;color:#6b7a7d}
input,select{font:inherit;color:#1f2a2e;background:#fff;border:1px solid #c9c3b3;border-radius:6px;padding:7px 9px;height:34px}
input.n{width:86px;text-align:right}
input.s{width:60px;text-align:right}
input[type=hidden]{display:none}
select.g{width:70px}
input:focus,select:focus{outline:2px solid #8fd0c6;border-color:#0b6b63}
.tiles{display:flex;gap:14px;margin-bottom:18px}
.tile{flex:1;background:#fff;border:1px solid #e1dccf;border-radius:10px;padding:14px 16px}
.tile .lab{display:block}
.tile .big{font-size:23px;font-weight:700;margin-top:4px;white-space:nowrap}
.tile .note{font-size:12px;color:#6b7a7d;margin-top:2px}
.tile.key{background:#14312f;border-color:#14312f;color:#fff}
.tile.key .lab,.tile.key .note{color:#a9c6bf}
.tile .plus{color:#0b6b63}
table.grid{width:100%;border-collapse:collapse}
.grid th{font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:#6b7a7d;text-align:left;padding:8px 6px;border-bottom:2px solid #e1dccf;white-space:nowrap}
.grid td{padding:9px 6px;border-bottom:1px solid #eee9dd;vertical-align:middle}
.grid tr:last-child td{border-bottom:none}
.grid .r{text-align:right;white-space:nowrap}
.grid .strong{font-weight:700}
.grid .muted{color:#7a888b;font-size:12px}
.grid tr.bad td{background:#fdf3f1}
.err{color:#a3341f;font-size:12.5px}
.tag{display:inline-block;border-radius:11px;padding:2px 10px;font-size:12px;font-weight:600;white-space:nowrap}
.tag.ok{background:#dff3e6;color:#17663a}
.tag.wait{background:#fdf0d2;color:#8a5a06}
.tag.no{background:#fbe1dc;color:#a3341f}
.tag.idle{background:#ece9e0;color:#5b6a6d}
.tag.blue{background:#dcecf7;color:#1c5a86}
.opts{font-size:12px;color:#4d5c5f;white-space:nowrap}
.opts label{text-transform:none;letter-spacing:0;font-size:12px;color:#4d5c5f;margin-right:8px}
.opts label{display:block;line-height:20px;white-space:nowrap}
.opts input{appearance:none;-webkit-appearance:none;display:inline-block;width:14px;height:14px;padding:0;border:1px solid #b5ae9c;border-radius:3px;vertical-align:-2px;margin:0 6px 0 0;background:#fff}
.opts input:checked{background:#12978b;border-color:#0b6b63}
.bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px}
.bar .space{flex:1}
.bar button,.bar .btn,.bar form,.row button{flex:none}
.scroll{overflow-x:auto}
button,.btn{font:inherit;font-weight:600;border-radius:7px;padding:8px 14px;border:1px solid #c9c3b3;background:#fff;color:#1f2a2e;cursor:pointer;display:inline-block;height:36px;line-height:18px}
button:hover,.btn:hover{background:#f5f2ea;text-decoration:none}
button.go,.btn.go{background:#0b6b63;border-color:#0b6b63;color:#fff}
button.go:hover{background:#095750}
button.warm,.btn.warm{background:#f2b84b;border-color:#e0a22f;color:#3a2a05}
button.quiet{border-color:transparent;background:transparent;color:#a3341f;padding:8px 6px}
button.mini{height:28px;padding:3px 10px;font-size:12px;line-height:18px;width:84px}
.field select.m{width:150px}
.field button{width:150px}
form.in{display:inline-flex;gap:6px;align-items:center;vertical-align:middle}
.msg{border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:13.5px}
.msg.good{background:#dff3e6;color:#17663a;border:1px solid #bfe3cc}
.msg.fail{background:#fbe1dc;color:#8c2a18;border:1px solid #f1c3ba}
.two{display:flex;gap:18px;align-items:flex-start}
.two>.card{flex:1}
.kv{border-collapse:collapse}
.kv th{font-weight:400;color:#6b7a7d;text-align:left;padding:3px 18px 3px 0;vertical-align:top;white-space:nowrap}
.kv td{padding:3px 0}
.hint{font-size:12px;color:#7a888b;margin-top:10px}
.planned{font-size:12px;color:#7a888b;border:1px dashed #c9c3b3;border-radius:7px;padding:7px 12px}
@media (max-width:900px){.shell{display:block}.side{width:auto}.tiles{flex-wrap:wrap}.two{display:block}}
`;
