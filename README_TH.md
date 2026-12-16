# EAGLE Group — CHRISTMAS 2026

โปรเจกต์นี้เป็นชุดเริ่มต้นสำหรับเกม **CHRISTMAS SURPRISE! — SCAN • SCRATCH • REVEAL**

## ไฟล์ในชุดนี้
- `index.html`, `style.css`, `game.js` — หน้าเกมขูดบนมือถือ
- `admin.html` — หน้าแนะนำผู้ดูแลระบบ (การจัดการจริงทำผ่าน Supabase Dashboard)
- `config.js` — ใส่ Supabase URL และ anon key
- `supabase/migrations/setup.sql` — สร้างตารางและนโยบายฐานข้อมูล
- `supabase/functions/play/index.ts` — สุ่มรางวัลบนฝั่งเซิร์ฟเวอร์

## สำคัญก่อนเปิดใช้งาน
เกมจะยังไม่สุ่มรางวัลจนกว่าจะตั้งค่า Supabase และ deploy Edge Function สำเร็จ

### 1) สร้าง Supabase project
1. เปิด https://supabase.com/ แล้วสมัคร/เข้าสู่ระบบ
2. สร้างโปรเจกต์ใหม่และเก็บรหัสฐานข้อมูลไว้ในที่ปลอดภัย
3. ไปที่ SQL Editor แล้ววางเนื้อหาไฟล์ `supabase/migrations/setup.sql` จากนั้นกด Run

### 2) Deploy Edge Function
ฟังก์ชัน `play` ต้องถูก deploy เป็น Supabase Edge Function ชื่อ `play` โดยใช้ Supabase CLI หรือวิธี deploy ที่ Supabase รองรับ
ตั้งค่า secrets `SUPABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY` ใน Supabase Function secrets เท่านั้น
**ห้ามใส่ service role key ใน `config.js` หรือไฟล์หน้าเว็บ**

### 3) ตั้งค่าเว็บ
1. เปิด Supabase Project Settings → API
2. คัดลอก Project URL และ anon/public key
3. ใส่ค่าแทน `YOUR_PROJECT_ID` และ `YOUR_SUPABASE_ANON_KEY` ใน `config.js`
4. อัปโหลดไฟล์เว็บทั้งหมดไป GitHub repository

### 4) เปิด GitHub Pages
1. ใน GitHub repository เปิด Settings → Pages
2. เลือก Deploy from a branch
3. เลือก branch `main` และ folder `/ (root)` แล้ว Save
4. รอ GitHub สร้างเว็บไซต์ แล้วเปิด URL ที่แสดงในหน้า Pages

## ค่าเริ่มต้นสัดส่วนการสุ่ม
- 🎁 ของขวัญพิเศษ — 5%
- ❤️ ส่งต่อความรัก — 15%
- 🌟 พระพรและความหวัง — 30%
- 🎄 สุขสันต์วันคริสต์มาส — 50%

ตัวเลขเป็น weight เริ่มต้นในตาราง `prizes` ไม่ใช่การรับประกันผลรางวัล หากมีการแก้ weight ต้องตรวจให้ผลรวมและสัดส่วนตรงกับความต้องการ

## ข้อจำกัดเรื่องการรับสิทธิ์ซ้ำ
ระบบใช้ browser ID ใน localStorage และ unique constraint ในฐานข้อมูลเพื่อกันการรับซ้ำจากเบราว์เซอร์เดิม แต่ผู้เล่นอาจล้างข้อมูล เปลี่ยนเบราว์เซอร์ หรือเปลี่ยนอุปกรณ์ได้ จึง **ไม่สามารถรับประกันการกันซ้ำ 100%** เมื่อไม่มีการยืนยันตัวตน

## หมายเหตุ
ไฟล์นี้เป็น starter project ยังต้องตั้งค่าและทดสอบ Supabase, Edge Function และ GitHub Pages ก่อนใช้งานกับผู้เล่นจริง
