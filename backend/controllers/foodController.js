const { GoogleGenerativeAI } = require('@google/generative-ai');

// Function to handle the analysis of food images
const analyzeFood = async (req, res) => {
  try {
    // 1. Check if an image file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'No image provided. Please upload an image file.' });
    }

    // 2. Extract buffer and mimetype
    const fileBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;

    // 3. Initialize Google Generative AI with API Key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: 'Server configuration error: GEMINI_API_KEY is missing.' });
    }
    
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Using gemini-2.5-flash as the latest multimodal model
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    // 4. Construct inline data payload
    const imagePart = {
      inlineData: {
        data: fileBuffer.toString('base64'),
        mimeType
      }
    };

    // 5. Build strict Instruction Prompt
    const prompt = `คุณคือนักโภชนาการที่เชี่ยวชาญการประเมินแคลอรีและสารอาหารจากภาพถ่าย จงวิเคราะห์รูปภาพนี้อย่างละเอียด หากภาพนี้ **ไม่ใช่รูปอาหารหรือเครื่องดื่ม** ให้คืนค่า JSON ว่า { "isFood": false } แต่หากเป็นรูปอาหาร ให้ประเมินและคืนค่าเป็น JSON FORMAT เท่านั้น ห้ามมีคำอธิบายเพิ่มเติม ห้ามมี Markdown Formatting (เช่น ห้ามใส่ \`\`\`json) โครงสร้าง JSON ต้องเป็นดังนี้: { "isFood": true, "name": "ชื่ออาหารภาษาไทย", "ingredients": ["ส่วนผสมหลักที่ 1", "ส่วนผสมหลักที่ 2", "ส่วนผสมหลักที่ 3"], "calories": 500, "macros": { "protein": 20, "carbs": 50, "fats": 15 } }`;

    // 6. Send request to AI
    const result = await model.generateContent([prompt, imagePart]);
    let responseText = result.response.text();

    // 7. Clean the output to parse JSON
    // Remove formatting like ```json ... ``` that the AI might add by mistake
    responseText = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();

    // 8. Parse and Return
    const parsedData = JSON.parse(responseText);
    return res.status(200).json(parsedData);

  } catch (error) {
    console.error('AI Analysis Error:', error);
    return res.status(500).json({ message: 'Failed to analyze the image', error: error.message });
  }
};

module.exports = {
  analyzeFood
};
