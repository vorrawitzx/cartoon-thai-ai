# สร้างตัวละครจากรูปที่ผู้ใช้ส่งมา

เป้าหมาย: **คล้ายพอให้จำได้** ไม่ต้องเหมือนเป๊ะ (หัวกลม สีพื้น)

## ขั้นตอน
1. ดูรูปจริง แล้วแยกชิ้นส่วน: ผม (ทรง+สี) · ผิว · เสื้อ (แบบ+สี) · กางเกง/กระโปรง · รองเท้า · ของแต่ง · รูปร่าง
   ถ้าเปิดรูปไม่เห็น ให้ขอแนบใหม่ ห้ามเดา
2. บอกผู้ใช้เป็นรายการสั้น ๆ ภาษาคน ("เสื้อฮู้ดเหลือง ผมตั้งสีน้ำตาล ใส่แว่น")
3. แปลงเป็น object แล้วใส่ไฟล์ `char.json` ในโฟลเดอร์โปรเจกต์ (ชื่อฟิลด์ด้านล่าง)
4. `W=360 node char_preview.mjs char.json && python3 sheet.py preview preview.jpg` เปิดดูเอง เทียบกับรูป แก้ แล้วส่งให้ผู้ใช้ดู
5. ผู้ใช้โอเคแล้ว ใช้ object เดิมทุกช็อต: `T.romanFront(p, ME, opts)` และตั้ง `key` การ์ดให้รวมชื่อ+ท่า
   จากนั้นคืน story.js (`web/story.js.bak`) หรือเขียนเรื่องใหม่ทับ และส่ง object ให้ผู้ใช้เก็บไว้ใช้คลิปหน้า

## ฟิลด์
| ส่วน | ฟิลด์ |
|---|---|
| เสื้อ | `tunic` สี · `top` = tee shirt tie stripes floral hoodie vest uniform jacket safety |
| กางเกง / กระโปรง | `pants` สีขา · `dress` สีกระโปรง |
| รองเท้า | `shoes` สี |
| ผม | `hair` สี · `style` = short spiky long bob pony twin curly side bald · `bun: true` |
| ผิว / รูปร่าง | `skin` สี · `child: true` (ใส่ `s: 0.7` ที่การ์ด) · `stout: true` |
| หมวก | `hat` = straw chef helmet hard nurse scarf (+`hatCol`) · `cap` สี |
| ของแต่ง | glasses earring goggles stetho (true) · moustache beard apron sash mask headset (สี) · `icon` = cross badge star |
| ของถือ | `item` = book box plan mic camera broom brush wrench scissors pan gavel guitar |

ของที่ไม่มีในตาราง (หางม้าสีรุ้ง หูแมว ผ้าคลุม ฯลฯ): วาดเพิ่มใน `romanFront` ของ `web/toon.js` ได้ แล้วเรนเดอร์ตรวจ

## ข้อควรระวัง
- รูปตัวละครมีลิขสิทธิ์หรือคนดัง: ไม่ลอก เสนอทำตัวละครใหม่ที่ได้แค่อารมณ์ใกล้กัน
- รูปตัวผู้ใช้หรือตัวละครที่วาดเอง: ทำได้เลย
