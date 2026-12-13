// Web sohbetinin araç katmanı: model function-call döngüsünde bu araçları uygular.

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "path";
import {
  hafizaAra,
  hafizaEkle,
  hafizaArsivle,
  hafizaDurum,
  hafizaBaglam,
  hafizaKonsolideEdilecekBulgular,
} from "./hafiza-db";
import { todoListele, todoOlustur, todoGuncelle, todoMetni } from "./todos";
import { notListele, notOku, notYaz } from "./notlar";
import { oturumListele, oturumOku } from "./oturum-depo";
import { webAra, sayfaOku } from "./web";
import { JARVIS_SESSION_DB } from "./paths";

const calistir = promisify(execFile);

const KOKLER = [
  "c:\\users\\serve",
].map((p) => p.toLowerCase());

function yolIzinli(yol: string): boolean {
  const mutlak = yol.toLowerCase().replace(/\//g, "\\");
  return KOKLER.some((k) => mutlak === k || mutlak.startsWith(k + "\\"));
}

// Kesici sistem komutları engelli (silme/kapatma/derin sistem işleri).
const YASAK_DESENLER = [
  /remove-item/i,
  /\bdel\b/i,
  /\brd\b/i,
  /\brm\b/i,
  /shutdown/i,
  /stop-computer/i,
  /restart-computer/i,
  /format-/i,
  /diskpart/i,
  /reg\s+delete/i,
  /takeown/i,
  /icacls/i,
  /set-executionpolicy/i,
  /clear-recyclebin/i,
];

export type AracTanimi = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export const ARAC_LISTESI: AracTanimi[] = [
  {
    type: "function",
    function: {
      name: "hafiza_ara",
      description:
        "Jarvis kalıcı hafızasında (tercihler, kararlar, proje bilgileri) tam metin arama yapar. Kullanıcının geçmiş tercih/karar/bilgi sorularında önce bunu kullan.",
      parameters: {
        type: "object",
        properties: {
          sorgu: { type: "string", description: "Aranacak kelime veya ifade (Türkçe)" },
          limit: { type: "number", description: "En fazla kaç sonuç (varsayılan 10)" },
        },
        required: ["sorgu"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "hafiza_ekle",
      description:
        "Doğrulanmış kalıcı bilgiyi, tercih, karar veya yöntemi hafızaya yazar. Kullanıcı açıkça 'bunu hatırla/kaydet' dediğinde veya önemli bir karar netleştiğinde kullan. Şüphede ekleme.",
      parameters: {
        type: "object",
        properties: {
          icerik: { type: "string", description: "Tek cümlelik net bilgi" },
          tur: {
            type: "string",
            enum: ["semantic", "episodic", "procedural"],
            description: "semantic=bilgi/tercih/karar, procedural=yöntem, episodic=olay",
          },
          kategori: { type: "string", description: "Örn: genel, proje, tercih" },
          anahtar_kelimeler: { type: "string", description: "Virgülle ayrılmak arama anahtarları" },
        },
        required: ["icerik"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "hafiza_baglam",
      description:
        "Bir konu için hafızadan kaynaklı, tarihli bağlam bloğu döndürür. Kullanıcı 'hatırlıyor musun, geçen ne demiştik, ne karar verdik' gibi sorduğunda kullan.",
      parameters: {
        type: "object",
        properties: { sorgu: { type: "string", description: "Konu/anahtar kelimeler" } },
        required: ["sorgu"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "hafiza_durum",
      description:
        "Hafıza motorunun özetini döndürür: tür/durum sayıları ve son kayıtlar. 'Hafızamda ne var' sorularında kullan.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "hafiza_konsolide",
      description:
        "Uzun bir konuşma/metin verip içinden kalıcı bilgi, tercih, karar ve yöntem çıkarıp hafızaya yazar. Kullanıcı 'şunu hafızaya al/konsolide et' dediğinde kullan.",
      parameters: {
        type: "object",
        properties: { metin: { type: "string", description: "Kaydedilecek konuşma/metin" } },
        required: ["metin"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "arsivle",
      description: "Eskimiş veya hatalı bir hafıza kaydını ID ile arşivler (silmez).",
      parameters: {
        type: "object",
        properties: { id: { type: "number", description: "Kayıt id (hafiza_ara sonucundan)" } },
        required: ["id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "powershell",
      description:
        "Windows PowerShell komutu çalıştırır (25 sn zaman aşımı). Dosya listeleme, durum sorgusu, içerik okuma gibi işlerde kullan. Silme/kapatma içeren komutlar sistem tarafından engellenir. Kullanıcıdan onay istenmeyen güvenlik-duyarlı işlerde komutu öner, çalıştırma.",
      parameters: {
        type: "object",
        properties: {
          komut: { type: "string", description: "Tek satır PowerShell komutu" },
          dizin: { type: "string", description: "Çalışma dizini (opsiyonel, varsayılan kullanıcı klasörü)" },
        },
        required: ["komut"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "todo_olustur",
      description: "Yapılacaklar listesine yeni maddeler ekler (bu sohbetin planı değil, kalıcı kişisel liste).",
      parameters: {
        type: "object",
        properties: {
          maddeler: { type: "array", items: { type: "string" }, description: "Yeni yapılacak işler" },
        },
        required: ["maddeler"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "todo_listele",
      description: "Tüm yapılacakları durumlarıyla listeler.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "todo_guncelle",
      description: "Bir yapılacakın durumunu değiştirir.",
      parameters: {
        type: "object",
        properties: {
          id: { type: "string", description: "Yapılacak kimliği (todo_listele'den)" },
          durum: { type: "string", enum: ["bekliyor", "yapiliyor", "tamam"] },
        },
        required: ["id", "durum"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "sohbet_ara",
      description:
        "Kullanıcının web'deki eski sohbetlerinde tam metin arama yapar. Geçen konuşmalarda bir şey arıyorsa kullan.",
      parameters: {
        type: "object",
        properties: {
          sorgu: { type: "string", description: "Aranacak kelime/cümle" },
          limit: { type: "number", description: "Maks eşleşme (varsayılan 8)" },
        },
        required: ["sorgu"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "not_listele",
      description: "Jarvis notlar klasöründeki markdown dosyalarını listeler.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "not_oku",
      description: "Bir not dosyasının içeriğini okur.",
      parameters: {
        type: "object",
        properties: { ad: { type: "string", description: "Dosya adı (uzantı opsiyonel)" } },
        required: ["ad"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "not_yaz",
      description:
        "Uzun bir bilgiyi/raporu kalıcı not dosyasına yazar veya mevcut nota ekleler. Kararlar, araştırma sonuçları ve uzun bilgiler için kullan.",
      parameters: {
        type: "object",
        properties: {
          ad: { type: "string", description: "Dosya adı, ör. 2026-12-13-kararlar" },
          icerik: { type: "string", description: "Markdown içerik" },
          ekleme: { type: "boolean", description: "true ise sonuna ekler, false ise üzerine yazar" },
        },
        required: ["ad", "icerik"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "dizin_listele",
      description:
        "Bir klasörün içeriğini listeler (ad, tür, boyut, tarih). Yalnızca C:\\Users\\serve altı. powershell'den daha hafif, salt okuma.",
      parameters: {
        type: "object",
        properties: { yol: { type: "string", description: "Klasör yolu" } },
        required: ["yol"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "hafiza_gecici_ekle",
      description:
        "Test/tanılama amaçlı GEÇİCİ hafıza kaydı ekler; normal aramalarda görünmez, arsivle ile temizlenebilir.",
      parameters: {
        type: "object",
        properties: { icerik: { type: "string", description: "Geçici test kaydı metni" } },
        required: ["icerik"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "oturum_listele",
      description:
        "Terminal Jarvis'in geçmiş sohbet oturumlarını listeler (kimlik, başlık, tarih, kayıt sayısı). Kullanıcı eski konuşmaları sorduğunda kullan.",
      parameters: {
        type: "object",
        properties: { limit: { type: "number", description: "Kaç oturum (varsayılan 15)" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "oturum_oku",
      description: "Bir terminal oturumunun mesaj dökümünü okur (oturum_listele'deki kimlik ile).",
      parameters: {
        type: "object",
        properties: {
          id: { type: "string", description: "Oturum kimliği (UUID)" },
          limit: { type: "number", description: "Maks mesaj sayısı (varsayılan 30)" },
        },
        required: ["id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "web_ara",
      description:
        "İnternette güncel bilgi araması (DuckDuckGo). Bilgin hafızada yoksa veya güncel olay/kütüphane/docs gerekiyorsa kullan.",
      parameters: {
        type: "object",
        properties: {
          sorgu: { type: "string", description: "Arama sorgusu" },
          limit: { type: "number", description: "Maks sonuç (varsayılan 6)" },
        },
        required: ["sorgu"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "sayfa_oku",
      description: "Bir web sayfasının metin içeriğini okur (web_ara sonuçlarına derin bakış).",
      parameters: {
        type: "object",
        properties: { baglanti: { type: "string", description: "http/https URL" } },
        required: ["baglanti"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "dosya_yaz",
      description:
        "Metin dosyası yazar veya mevcut dosyaya ekler. Yalnızca C:\\Users\\serve altı, yalnızca metin türü uzantılar (.md .txt .json .ps1 .py .js .ts .tsx .css .html .yaml .ini .csv). Silme yoktur; üzerine yazma ekleme=false ile olur.",
      parameters: {
        type: "object",
        properties: {
          yol: { type: "string", description: "Tam dosya yolu" },
          icerik: { type: "string", description: "Yazılacak metin" },
          ekleme: { type: "boolean", description: "true: sonuna ekle, false: üzerine yaz (varsayılan false)" },
        },
        required: ["yol", "icerik"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "dosya_oku",
      description:
        "Bir metin dosyasının ilk 200 satırını okur (en fazla 20 KB). Yalnızca C:\\Users\\serve altındaki dosyalar.",
      parameters: {
        type: "object",
        properties: {
          yol: { type: "string", description: "Tam dosya yolu" },
          satir: { type: "number", description: "Kaç satır okunacak (varsayılan 200)" },
        },
        required: ["yol"],
      },
    },
  },
];

function kisalt(metin: string, sinir = 8000): string {
  if (metin.length <= sinir) return metin;
  return metin.slice(0, sinir) + `\n…(kesildi, ${metin.length - sinir} karakter daha)`;
}

export async function aracUygula(
  ad: string,
  girdi: Record<string, unknown>,
  baglam: { model?: string } = {}
): Promise<string> {
  switch (ad) {
    case "hafiza_ara": {
      const sorgu = String(girdi.sorgu ?? "").trim();
      if (!sorgu) return "hata: sorgu boş";
      const limit = Math.min(Number(girdi.limit ?? 10) || 10, 30);
      const sonuclar = hafizaAra(sorgu, limit);
      if (sonuclar.length === 0) return "Sonuç yok: hafızada eşleşen active kayıt bulunamadı.";
      return sonuclar
        .map(
          (k) =>
            `[#${k.id}] (${k.tur}/${k.kategori}) ${k.icerik} — ${k.created_at.slice(0, 10)}`
        )
        .join("\n");
    }
    case "hafiza_ekle": {
      const icerik = String(girdi.icerik ?? "").trim();
      if (!icerik) return "hata: içerik boş";
      const sonuc = hafizaEkle({
        icerik,
        tur: girdi.tur ? String(girdi.tur) : "semantic",
        kategori: girdi.kategori ? String(girdi.kategori) : "genel",
        anahtarKelimeler: girdi.anahtar_kelimeler ? String(girdi.anahtar_kelimeler) : "",
      });
      return sonuc.yeni
        ? `Kayıt eklendi (id=${sonuc.id}).`
        : `Bu bilgi zaten hafızada mevcut (id=${sonuc.id}), tekrar eklenmedi.`;
    }
    case "hafiza_baglam": {
      const sorgu = String(girdi.sorgu ?? "").trim();
      if (!sorgu) return "hata: sorgu boş";
      return hafizaBaglam(sorgu, 10);
    }
    case "hafiza_durum": {
      const d = hafizaDurum();
      return JSON.stringify(d, null, 1);
    }
    case "hafiza_konsolide": {
      const metin = String(girdi.metin ?? "").trim();
      if (!metin) return "hata: metin boş";
      const model = baglam.model ?? "qwen4-iq4";
      try {
        const bulgular = await hafizaKonsolideEdilecekBulgular(metin, model);
        if (bulgular.length === 0) return "Kalıcı bilgi çıkarılamadı (metin geçici veya tekrar niteliğinde).";
        const sonuclar = bulgular.map((b) => {
          const r = hafizaEkle({ icerik: b.icerik, tur: b.tur, kategori: b.kategori, anahtarKelimeler: b.anahtarKelimeler, oturum: "web-konsol" });
          return r.yeni ? `+ #${r.id} ${b.icerik.slice(0, 70)}` : `= zaten var: ${b.icerik.slice(0, 70)}`;
        });
        return sonuclar.join("\n");
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "hafiza_gecici_ekle": {
      const icerik = String(girdi.icerik ?? "").trim();
      if (!icerik) return "hata: içerik boş";
      const sonuc = hafizaEkle({ icerik, kategori: "test", gecici: true });
      return sonuc.yeni
        ? `Geçici kayıt eklendi (id=${sonuc.id}); normal aramalarda görünmez, arsivle ile temizle.`
        : `Zaten var (id=${sonuc.id}).`;
    }
    case "oturum_listele": {
      const limit = Math.min(Number(girdi.limit ?? 15) || 15, 40);
      const liste = oturumListele(limit);
      if (liste.length === 0) return "(oturum geçmişi boş)";
      return liste.map((o) => `${o.id}  ${o.olusturma}  [${o.kayit} kayıt]  ${o.baslik}`).join("\n");
    }
    case "oturum_oku": {
      try {
        return kisalt(oturumOku(String(girdi.id ?? ""), Math.min(Number(girdi.limit ?? 30) || 30, 80)), 12000);
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "web_ara": {
      const sorgu = String(girdi.sorgu ?? "").trim();
      if (!sorgu) return "hata: sorgu boş";
      try {
        const sonuclar = await webAra(sorgu, Math.min(Number(girdi.limit ?? 6) || 6, 10));
        if (sonuclar.length === 0) return "Sonuç bulunamadı.";
        return sonuclar
          .map((s, i) => `${i + 1}. ${s.baslik}\n   ${s.baglanti}\n   ${s.ozet.slice(0, 300)}`)
          .join("\n");
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "sayfa_oku": {
      try {
        return await sayfaOku(String(girdi.baglanti ?? ""));
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "dosya_yaz": {
      const yol = String(girdi.yol ?? "").trim();
      const icerik = String(girdi.icerik ?? "");
      if (!yol || !icerik.trim()) return "hata: yol ve içerik gerekli";
      if (!yolIzinli(yol)) return "hata: yalnızca C:\\Users\\serve altına yazılabilir.";
      const uzanti = path.extname(yol).toLowerCase();
      const izinliUzantilar = [".md", ".txt", ".json", ".ps1", ".py", ".js", ".ts", ".tsx", ".css", ".html", ".yaml", ".yml", ".ini", ".csv", ".log"];
      if (!izinliUzantilar.includes(uzanti))
        return `hata: ${uzanti || "uzantısız"} yazılamaz; metin türleri: ${izinliUzantilar.join(" ")}`;
      const mutlak = path.resolve(yol);
      const karaListe = [
        "\\\\windows", "\\\\program files", "\\\\programdata", "\\\\appdata\\local\\microsoft\\windowsapps", "\\$recycle.bin", "\\appdata\\local\packages",
      ];
      const asagi = mutlak.toLowerCase();
      if (karaListe.some((k) => asagi.includes(k))) return "hata: bu konuma yazılamaz.";
      try {
        if (girdi.ekleme) {
          const { appendFile, writeFile, mkdir } = await import("node:fs/promises");
          try {
            await appendFile(mutlak, icerik + "\n", "utf8");
          } catch {
            await mkdir(path.dirname(mutlak), { recursive: true });
            await writeFile(mutlak, icerik + "\n", "utf8");
          }
          return `Dosyaya eklendi: ${mutlak}`;
        }
        const { writeFile, mkdir } = await import("node:fs/promises");
        await mkdir(path.dirname(mutlak), { recursive: true });
        await writeFile(mutlak, icerik.trimEnd() + "\n", "utf8");
        return `Dosya yazıldı: ${mutlak} (${Buffer.byteLength(icerik)} bayt)`;
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "arsivle": {
      const id = Number(girdi.id);
      if (!Number.isFinite(id)) return "hata: geçersiz id";
      return hafizaArsivle(id)
        ? `Kayıt #${id} arşivlendi.`
        : `Kayıt #${id} arşivlenemedi (zaten arşivli ya da yok).`;
    }
    case "todo_olustur": {
      const maddeler = Array.isArray(girdi.maddeler) ? girdi.maddeler.map(String) : [];
      if (maddeler.length === 0) return "hata: maddeler boş";
      const eklenen = await todoOlustur(maddeler);
      return "Eklenenler:\n" + todoMetni(eklenen);
    }
    case "todo_listele": {
      return todoMetni(await todoListele());
    }
    case "todo_guncelle": {
      const id = String(girdi.id ?? "");
      const durum = String(girdi.durum ?? "") as "bekliyor" | "yapiliyor" | "tamam";
      if (!["bekliyor", "yapiliyor", "tamam"].includes(durum)) return "hata: geçersiz durum";
      const oldu = await todoGuncelle(id, durum);
      return oldu ? `Yapılacak ${id} → ${durum}` : `hata: ${id} bulunamadı`;
    }
    case "sohbet_ara": {
      const sorgu = String(girdi.sorgu ?? "").trim();
      if (!sorgu) return "hata: sorgu boş";
      try {
        const Database = (await import("better-sqlite3")).default;
        const db = new Database(
          JARVIS_SESSION_DB,
          { readonly: true, fileMustExist: true }
        );
        const kelime = sorgu.split(/\s+/).filter((k) => k.length >= 3).slice(0, 3);
        const kosullar = kelime.map(() => "LOWER(i.message_json) LIKE ?").join(" AND ");
        let satirlar: { session_id: string; baslik: string; tarih: string | null; metin: string }[] = [];
        if (kelime.length > 0) {
          satirlar = db
            .prepare(
              `SELECT i.session_id, COALESCE(s.title,'(başlıksız)') AS baslik,
                      substr(s.created_at,1,16) AS tarih,
                      substr(i.message_json,1,220) AS metin
               FROM session_items i JOIN sessions s ON s.id = i.session_id
               WHERE i.item_type='message' ${kosullar}
               ORDER BY s.created_at DESC LIMIT ?`
            )
            .all(...kelime.map((k) => `%${k.toLowerCase()}%`), Math.min(Number(girdi.limit ?? 8) || 8, 20)) as typeof satirlar;
        }
        db.close();
        if (satirlar.length === 0) return `"${sorgu}" için eşleşme bulunamadı.`;
        return satirlar.map((m) => `[${m.tarih}] (${m.baslik})\n  ${m.metin.replace(/\s+/g, " ")}`).join("\n\n");
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "not_listele": {
      const liste = await notListele();
      if (liste.length === 0) return "(notlar klasörü boş)";
      return liste.map((n) => `${n.tarih}  ${n.ad}  (${n.boyut} bayt)`).join("\n");
    }
    case "not_oku": {
      try {
        return await notOku(String(girdi.ad ?? ""));
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "not_yaz": {
      try {
        return await notYaz(String(girdi.ad ?? ""), String(girdi.icerik ?? ""), Boolean(girdi.ekleme));
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "dizin_listele": {
      const yol = String(girdi.yol ?? "").trim();
      if (!yol) return "hata: yol boş";
      if (!yolIzinli(yol)) return "hata: yalnızca C:\\Users\\serve altı listelenebilir.";
      try {
        const girdiler = await readdir(yol);
        const satirlar: string[] = [];
        for (const ad of girdiler.slice(0, 300)) {
          try {
            const st = await stat(path.join(yol, ad));
            satirlar.push(`${st.isDirectory() ? "[dizin]" : "[dosya]"} ${ad}  ${st.isDirectory() ? "" : st.size + " bayt  "}${st.mtime.toISOString().slice(0, 10)}`);
          } catch {
            satirlar.push(`[?] ${ad}`);
          }
        }
        return satirlar.join("\n") || "(boş klasör)";
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    case "powershell": {
      const komut = String(girdi.komut ?? "").trim();
      if (!komut) return "hata: komut boş";
      const yasak = YASAK_DESENLER.find((r) => r.test(komut));
      if (yasak)
        return "hata: bu komut güvenlik gereği engellendi (silme/kapatma/derin sistem işlemi). Kullanıcıya yönlendir, komutu kendisi çalıştırsın.";
      const dizin = String(girdi.dizin ?? "C:\\Users\\serve");
      if (!yolIzinli(dizin)) return "hata: çalışma dizini C:\\Users\\serve altında olmalı.";
      try {
        const { stdout, stderr } = await calistir(
          "powershell.exe",
          ["-NoProfile", "-NonInteractive", "-Command", komut],
          { cwd: dizin, timeout: 25_000, windowsHide: true, maxBuffer: 1024 * 1024 }
        );
        return kisalt((stdout + (stderr ? `\n[stderr]\n${stderr}` : "")).trim() || "(boş çıktı)");
      } catch (e) {
        const h = e as { stdout?: string; message?: string };
        return "hata: " + kisalt((h.stdout ?? h.message ?? String(e)).trim(), 2000);
      }
    }
    case "dosya_oku": {
      const yol = String(girdi.yol ?? "").trim();
      if (!yol) return "hata: yol boş";
      if (!yolIzinli(yol)) return "hata: yalnızca C:\\Users\\serve altındaki dosyalar okunabilir.";
      const satir = Math.min(Number(girdi.satir ?? 200) || 200, 400);
      try {
        const ham = await readFile(yol, "utf8");
        const satirlar = ham.split(/\r?\n/).slice(0, satir);
        return kisalt(satirlar.join("\n"), 20_000);
      } catch (e) {
        return "hata: " + (e instanceof Error ? e.message : String(e));
      }
    }
    default:
      return `hata: bilinmeyen araç (${ad})`;
  }
}