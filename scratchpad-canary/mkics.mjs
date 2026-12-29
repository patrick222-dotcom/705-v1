export function sixWeekIcs(startDate){ // startDate YYYY-MM-DD
  const [y,m,d]=startDate.split('-').map(Number);
  const base=Date.UTC(y,m-1,d);
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NurseGrid//EN'];
  let n=0;
  for(let w=0;w<6;w++){
    for(const off of [0,2,4]){
      const t=new Date(base+((w*7+off)*86400000));
      const ds=t.toISOString().slice(0,10).replace(/-/g,'');
      n++;
      lines.push('BEGIN:VEVENT',
        `UID:ng-${ds}-${n}@app.nursegrid.com`,
        `DTSTART:${ds}T184500`,
        `DTEND:${ds}T0645 00`.replace(' ',''),
        'SUMMARY:12 HR NIGHT',
        'END:VEVENT');
    }
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
