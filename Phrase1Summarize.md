# รวบรวมสรุปผลงาน Phase 1 - Authentication (Macro Scanner App)

เอกสารฉบับนี้สรุปภาพรวมทั้งหมดของการพัฒนาโครงสร้างรากฐานของโปรเจกต์ `Macro Scanner` ข้อมูลในส่วนนี้ประกอบไปด้วย Tech Stack, สถาปัตยกรรมโฟลเดอร์รันงาน (Folder Architecture) และหลักการทำงาน (Logic Flow) ของฝั่ง Backend และ Frontend

---

## 1. ข้อมูลทั่วไป (Tech Stack & Architecture)
**รูปแบบโปรเจกต์:** แยกส่วนบริการชัดเจนแบบ Client-Server Architecture (RESTful API)
*   **Backend (Server):** Node.js + Express.js
*   **Database:** MongoDB (ผ่าน Mongoose ORM)
*   **Frontend (Client):** React Native (Expo CLI)
*   **State Management:** Zustand (จัดการตัวแปร Global ฝั่ง Frontend)
*   **Security (Auth):**
    *   รหัสผ่าน: Hashing ผ่าน `bcrypt`
    *   ตัวตนผู้ใช้: JWT (JSON Web Tokens)
    *   การบันทึกฝั่งเครื่องมือถือ: เข้ารหัสเก็บด้วย `expo-secure-store`

---

## 2. โครงสร้างฐานข้อมูล (Database Schema)
ฐานข้อมูลมีตารางหลักคือ `User` ที่จัดเก็บข้อมูลที่จำเป็นต่อแอปพลิเคชันสายสุขภาพดังนี้:
*   `email`: (String) เป็น Unique สำหรับแต่ละบุคคล
*   `password`: (String) เก็บในรูปแบบ Hash 
*   `targetCalories`: (Number) จำนวนแคลอรี่เป้าหมายต่อวัน (ค่าเริ่มต้นคือ 2000)
*   `targetMacros`: (Object) สัดส่วนโภชนาการเป้าหมาย
    *   `protein`: ค่าเริ่มต้น 150g
    *   `carb`: ค่าเริ่มต้น 200g
    *   `fat`: ค่าเริ่มต้น 65g

---

## 3. สรุปฝั่ง Backend (API Service)
ระบบโฟลเดอร์ย่อย `backend/` จัดสรรตามมาตรฐาน MVC-like (แบ่งส่วน Route / Controller / Model):

1.  **`models/User.js`**: กำหนดหน้าตาข้อมูล Mongoose Schema
2.  **`controllers/authController.js`**: ควบคุม Logic การทำงาน
    *   `register()`: รับ `email`, `password` -> เช็คอีเมลซ้ำ -> Hash รหัสผ่าน -> บันทึกลงบานข้อมูล
    *   `login()`: รับ ข้อมูล Login -> เช็คความถูกต้อง -> สร้าง JWT Token ส่งกลับให้ Client
3.  **`routes/authRoutes.js`**: ผูกเส้นทาง (Endpoint) เข้ากับ Controller 
    *   `POST /api/auth/register`
    *   `POST /api/auth/login`
4.  **`middleware/authMiddleware.js`**: เป็นตัวด่านหน้า (Guard) ที่ทำหน้าที่ตรวจสอบ Header `Authorization: Bearer <token>` หาก Token ถูกต้อง จะอนุญาตให้ไปทำ Route ต่อไปได้ (ใช้เตรียมพร้อมสำหรับ Phase ต่อๆ ไป)
5.  **`server.js`**: ไฟล์หลักที่รวมทุกอย่าง (Connect Database, Setup CORS, Mount Routes) ไว้ที่นี่ 

---

## 4. สรุปฝั่ง Frontend (Mobile App)
ระบบโฟลเดอร์ย่อย `frontend/` สร้างด้วย React Native สไตล์ UI เป็นแบบ Minimal & Modern (เน้นขอบมน โทน Emerald Green ผสม White/Gray):

1.  **การตั้งค่า API (`config/api.js`)**: 
    *   เป็นตัวแปรกลาง (`API_URL`) ที่ชี้เป้าไปยัง Backend ช่วยให้การจัดเปลี่ยน IP สำหรับการเทสต์ข้ามเครื่อง (เช่น แก้เป็น `192.168.x.x` เพื่อเทสต์ด้วยแอป Expo Go) ทำได้สะดวกรวดเร็วในจุดเดียว
2.  **ตัวจัดการ State (`store/authStore.js`)**:
    *   เขียนด้วย Zustand ทำการเก็บ `user` และ `token` แบบ Global
    *   มีฟังก์ชันอำนวยความสะดวก: `login()`, `logout()`, และ `checkAuth()` 
    *   ใช้ `expo-secure-store` ในการจำสถานะผู้ใช้ลงในความจำถาวรของเครื่องมือถือ
3.  **ระบบนำทาง (`navigation/AppNavigator.js`)**:
    *   แบ่งออกเป็น 2 Stack ที่ชัดเจนคือ `AuthStack` (ไม่มี Token แจ้งให้ล็อกอิน/ลงทะเบียน) และ `MainStack` (มี Token ให้ทำงานหน้าหลักได้)
    *   เมื่อ `checkAuth()` พบว่ามี Token จะเกิด **Auto-Login** เด้งพาไป `MainStack` โดยอัตโนมัติ
4.  **หน้าจอต่างๆ (`screens/`)**:
    *   **LoginScreen**: หน้าเข้าระบบด้วย Email / Password มีปุ่ม Sign In (สีเขียวหลัก)
    *   **RegisterScreen**: หน้าสร้างบัญชี มีการเช็ค Confirm Password ว่าต้องตรงกัน
    *   **HomeScreen**: หน้า Dashboard ชั่วคราว แสดงรายละเอียด Email ที่ล็อกอินเข้ามา พร้อมปุ่มโชว์แนวทางการลบ Token (Log Out สีแดง)

---

## 5. บทสรุปและสิ่งที่จะทำงานต่อใน Phase ถัดไป
ผลงานใน **Phase 1 เสร็จสิ้น 100% ตามข้อกำหนดแล้ว** ระบบลงทะเบียนและเข้าสู่ระบบ สามารถคุยกับ Backend และฐานข้อมูลได้จริง และเมื่อระบบถูกปิด-เปิดใหม่ ก็สามารถ Auto-Login ใช้งานต่อได้อย่างปลอดภัย (ผ่าน Secured Store)

**การต่อยอดใน Phase ต่อๆ ไป:**
ระบบ Authentication นี้ ได้สร้างฐานสำคัญ (Token Guard Context) ที่จะอนุญาตให้ Frontend สามารถส่ง Request พร้อม Token ใช้วิธี **Protected Routes** ดึงข้อมูลในส่วนอื่นๆ เช่น การเพิ่มเมนูอาหาร, การสแกนมาโคร, หรือการปรับปรุงเป้าหมาย Macro Target ได้อย่างปลอดภัยครับ.
