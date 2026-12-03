const colors = ["#e3fa60", "#b9a1ff", "#ff936d", "#78dce9"];
function icon(name) {
  return (
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' +
    icons[name]
      .map(
        ([tag, attrs]) =>
          "<" +
          tag +
          " " +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>"
  );
}
function star(x, y, r, c) {
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    r +
    ')"><path class="twinkle" fill="' +
    c +
    '" stroke="none" d="M0 -1 Q.08 -.11 .82 0 Q.1 .08 0 1 Q-.09 .1 -.82 0 Q-.08 -.1 0 -1"/></g>'
  );
}
function hero() {
  const blocks = [
    [115, 45, -14],
    [239, 16, 9],
    [164, 157, 7],
    [293, 133, -13],
  ];
  return `<svg class="heroArt" viewBox="0 0 500 290" aria-hidden="true">
 <g fill="none" stroke="#888887" stroke-width="1.4" stroke-dasharray="5 7"><ellipse cx="257" cy="148" rx="218" ry="72" transform="rotate(-22 257 148)"/><path d="M162 225C-12 318 35 148 125 110"/></g>
 ${blocks
   .map(
     (
       [x, y, a],
       i,
     ) => `<g transform="translate(${x} ${y}) rotate(${a} 51 51)"><g class="float" style="--delay:-${i * 1.2}s">
 <rect width="101" height="104" y="7" rx="18" fill="${["#92a32c", "#7054c3", "#bd5037", "#308ea4"][i]}" stroke="#101011" stroke-width="3"/>
 <rect width="101" height="101" rx="18" fill="${colors[i]}" stroke="#101011" stroke-width="3"/>
 <rect x="5" y="5" width="91" height="91" rx="14" stroke="#161617" opacity=".33" fill="none"/>
 <text x="50" y="73" text-anchor="middle" fill="#141417" style="font:650 66px Fraunces">${"WORD"[i]}</text>
 <text x="80" y="88" style="font:bold 14px DM">${[4, 1, 1, 2][i]}</text></g></g>`,
   )
   .join("")}
 ${star(65, 118, 23, colors[0]) + star(406, 99, 19, "white") + star(435, 195, 12, colors[1]) + star(118, 218, 14, colors[1]) + star(205, 20, 8, "white") + star(300, 271, 10, colors[0])}
 <path d="M94 44l-15 -17m7 31l-22 -8m47 -19l-4 -15M418 232l20 12m-29 1l10 16" fill="none" stroke="#eff0da" stroke-width="3" stroke-linecap="round"/>
 </svg>`;
}
const drawings = [
  '<path d="M49 39V10l25 4-8 6 7 6-24-3M54 68l22-29 24 30Z"/><path d="M16 69l34-43 31 43Z"/><path d="M35 46l11-5 6 6 6-5 6 4M19 69h82M57 55l7 10" fill="none"/>',
  '<path transform="rotate(10 70 46)" d="M78 17L55 50h13l-5 24 27-37H76l10-20Z"/><path d="M53 7L21 47h19l-6 26 34-43H49L65 7Z"/><path fill="none" d="M28 43l18-23"/>',
  '<g transform="rotate(12 75 47)"><rect x="51" y="25" width="47" height="45" rx="16"/><path fill="none" d="M68 43v4m14-5v4m-14 7q7 8 14 0"/></g><g transform="rotate(-12 41 34)"><rect x="17" y="10" width="48" height="48" rx="16"/><path fill="none" d="M33 27v5m15-5v5m-15 8q8 9 16 0"/></g>',
  '<g transform="rotate(-9 48 45)"><rect x="20" y="17" width="54" height="54" rx="9"/><path fill="none" d="M38 18v52m18-52v52M21 35h52M21 53h52"/></g><g transform="rotate(37 75 34)"><path d="M67 57V10q0-7 8-7t8 7v47l-8 13Z"/><path fill="none" d="M67 17h16m-8 1v38m-8 1h16m-11 8h6"/></g>',
];
function art(i) {
  return `<svg class="art" viewBox="0 0 116 82" aria-hidden="true"><g fill="currentColor" stroke="#17171a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${drawings[i]}</g>${star(11, 27, 8, "currentColor") + star(101, 16, 7, "currentColor")}<path d="M9 51l5 2M103 42l7 -3m-5 10h8" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>`;
}
