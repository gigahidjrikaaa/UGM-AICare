export interface SimasterImportData {
  nim?: string;
  name?: string;
  faculty?: string;
  department?: string;
  major?: string;
  batch_year?: string;
  email?: string;
  photo_url?: string;
}

export type ImportStep = "ready" | "waiting" | "preview" | "importing" | "success";

export function buildBookmarkletCode(origin: string): string {
  return `javascript:(function(){if(!window.location.hostname.includes('simaster.ugm.ac.id')){alert('⚠️ Buka halaman ini di simaster.ugm.ac.id terlebih dahulu!');return;}var d={},t=document.body.innerText;var np=[/NIM[:\\s]*([0-9]+\\/[0-9]+\\/[0-9]+)/i,/NIM[:\\s]*([0-9]{6,})/i];for(var p of np){var m=t.match(p);if(m){d.nim=m[1].trim();break;}}var nm=[/Nama\\s+Lengkap[:\\s]*([A-Za-z\\s\\.,']+?)(?=\\n|Tempat|NIM|Email|$)/i,/Nama[:\\s]*([A-Za-z\\s\\.,']+?)(?=\\n|Tempat|NIM|Email|Fakultas|$)/i];for(var p of nm){var m=t.match(p);if(m&&m[1].trim().length>2){d.name=m[1].trim().replace(/\\s+/g,' ');break;}}var fm=t.match(/Fakultas[:\\s]*([A-Za-z\\s]+?)(?=\\n|Departemen|Program|Prodi|$)/i);if(fm)d.faculty=fm[1].trim();var dm=t.match(/Departemen[:\\s]*([A-Za-z\\s]+?)(?=\\n|Program|Prodi|Angkatan|$)/i);if(dm)d.department=dm[1].trim();var pm=[/Program\\s+Studi[:\\s]*([A-Za-z\\s\\-]+?)(?=\\n|Angkatan|Fakultas|$)/i,/Prodi[:\\s]*([A-Za-z\\s\\-]+?)(?=\\n|Angkatan|$)/i];for(var p of pm){var m=t.match(p);if(m){d.major=m[1].trim();break;}}var am=t.match(/Angkatan[:\\s]*([0-9]{4})/i);if(am)d.batch_year=am[1];var em=t.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]*ugm\\.ac\\.id)/i);if(em)d.email=em[1];if(!d.nim&&!d.name){alert('❌ Data tidak ditemukan. Pastikan Anda di halaman profil SIMASTER.');return;}var e=btoa(unescape(encodeURIComponent(JSON.stringify(d))));window.location.href='${origin}/profile/simaster-import?data='+e;})();`;
}
