const starIcon='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 1.5 2.5 5.1 5.6.8-4.1 4 .9 5.6L10 14.4l-5 2.6.9-5.6-4.1-4 5.6-.8Z"/></svg>';
export function spellProgress(stars:number,level:number){
 const count=Math.max(1,Math.min(7,Math.floor(stars)));
 return `<b class="spell-progress"><span class="spell-stars" role="img" aria-label="별 ${count}개">${starIcon.repeat(count)}</span><span class="spell-stars-compact" role="img" aria-label="별 ${count}개">${starIcon}<span>×${count}</span></span><span class="spell-level">Lv. ${level}</span></b>`;
}
