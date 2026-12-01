// Stable server paging avoids PostgREST's default 1,000-row response cap.
export async function fetchAllRows(db,table,columns='*',filter=q=>q,onPage=()=>{},orderColumn='id'){
 const rows=[];const size=500;
 for(let offset=0;offset<1000000;offset+=size){
  const {data,error}=await filter(db.from(table).select(columns)).order(orderColumn).range(offset,offset+size-1);
  if(error)throw error;
  if(!Array.isArray(data))throw Error('Respons data tidak valid: '+table);
  rows.push(...data);onPage(rows.length);
  if(data.length<size)return rows;
 }
 throw Error('Data terlalu besar untuk dimuat sekaligus. Hubungi Owner.');
}
