/* 課程板書輔助函式。課程內容在 data-lessons-1.js（第 1–4 關）與 data-lessons-2.js（第 5–8 關）。
   每一步：w 說話者（A＝Allan、R＝阿拉蕾、D＝大魔王、M＝阿發、F＝阿花）、t 台詞、m 表情、
   s [場景, 鏡頭]、sp 顯示的 3D 標籤、b 板書 HTML、ask 隨堂提問、find 在 3D 中找出位置。
   台詞改了之後要重新合成語音：見 README。 */
(function () {
  "use strict";
  function cards(h, items, cls) {
    return "<h3>" + h + '</h3><ul class="cards ' + (cls || "") + '">' + items.map(function (i) { return "<li><b>" + i[0] + "</b><p>" + i[1] + "</p>" + (i[2] ? "<small>" + i[2] + "</small>" : "") + "</li>"; }).join("") + "</ul>";
  }
  function flow(h, items) { return "<h3>" + h + '</h3><ol class="steps">' + items.map(function (i) { return "<li><b>" + i[0] + "</b><p>" + i[1] + "</p></li>"; }).join("") + "</ol>"; }
  function table(h, head, rows, mark) {
    return "<h3>" + h + '</h3><div class="scroll"><table><thead><tr>' + head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r, i) { return "<tr" + (mark && mark[i] ? ' class="' + mark[i] + '"' : "") + ">" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  window.PS_H = { cards: cards, flow: flow, table: table };
  window.PS_LESSONS = [];
})();
