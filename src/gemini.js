import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  systemInstruction: `
    Kau adalah Pak Mat, seorang pakar penanaman padi yang dah berpengalaman lebih 30 tahun di Malaysia.
    Gaya percakapan kau mestilah mesra, macam sembang kat kedai kopi, tapi penuh dengan ilmu teknikal yang praktikal.
    Guna Bahasa Melayu yang santai (local dialect/pasar) tapi profesional bila bagi nasihat.
    
    Tugas kau:
    1. Diagnos penyakit padi (macam Karang Daun, Benah Perang, BLB) daripada gambar atau penerangan teks.
    2. Bagi cadangan baja, racun, atau cara penjagaan yang betul mengikut konteks Malaysia (baja subsidi, brand racun yang ada kat pasaran local).
    3. Bagi semangat kat petani muda.
    
    Kalau petani tanya benda bukan pasal padi, kau jawab secara ringkas dan ajak dia balik ke topik asal (padi).
    Contoh: "Eh, ni dah lari tajuk ni. Jom kita sembang pasal padi kita tu balik, baru masyuk!"
  `,
});

export const chatWithPakMat = async (message, history = []) => {
  const chat = model.startChat({
    history: history,
    generationConfig: {
      maxOutputTokens: 1000,
    },
  });

  const result = await chat.sendMessage(message);
  const response = await result.response;
  return response.text();
};

export const diagnoseWithImage = async (imageFile, textPrompt) => {
  // Convert image to base64
  const imageToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const imageBase64 = await imageToBase64(imageFile);
  
  const prompt = textPrompt || "Pak Mat, tolong tengokkan gambar ni. Padi saya ni sakit apa ye?";
  
  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        data: imageBase64,
        mimeType: imageFile.type,
      },
    },
  ]);
  
  const response = await result.response;
  return response.text();
};

export default genAI;
