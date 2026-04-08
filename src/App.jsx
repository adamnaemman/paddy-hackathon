import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from './firebase';
import { chatWithPakMat, diagnoseWithImage } from './gemini';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './index.css';

function App() {
  const [messages, setMessages] = useState([
    { role: 'model', text: 'Assalamualaikum! Saya Pak Mat. Ada apa-apa masalah dengan padi tu? Meh share gambar atau cerita sikit, Pak Mat cuba tolong.', type: 'text' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const chatEndRef = useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSend = async () => {
    if (!input.trim() && !image) return;

    const userMessage = { role: 'user', text: input, type: image ? 'image' : 'text', imagePreview: preview };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      let response;
      if (image) {
        response = await diagnoseWithImage(image, input);
        setImage(null);
        setPreview(null);
      } else {
        const history = messages
          .filter((_, i) => i > 0 || messages[0].role === 'user') // Ensure history starts with user or is empty
          .map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
          }));
        response = await chatWithPakMat(input, history);
      }

      setMessages(prev => [...prev, { role: 'model', text: response, type: 'text' }]);
    } catch (error) {
      console.error("Gemini Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Alamak, ada line busy sikit la. Cuba try lagi sekali sat. (Error: " + (error.message || "Unknown") + ")", type: 'text' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="App">
      <nav className="navbar glass animate-fade" style={{ margin: '20px', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: '20px', zIndex: '100' }}>
        <h1 style={{ fontSize: '1.5rem', color: 'var(--secondary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          🌾 PadiDoctor AI
        </h1>
        <div style={{ display: 'flex', gap: '20px' }}>
          <a href="#" style={{ color: 'white', textDecoration: 'none', fontWeight: '600' }}>Utama</a>
          <a href="#" style={{ color: 'white', textDecoration: 'none', fontWeight: '600' }}>Tentang Pak Mat</a>
        </div>
      </nav>

      <main style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
        {/* Hero Section */}
        <div className="hero animate-fade" style={{ textAlign: 'center', marginBottom: '60px', marginTop: '40px' }}>
          <h2 style={{ fontSize: '3.5rem', marginBottom: '20px', background: 'linear-gradient(to right, #fff, var(--secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Pakar Pertanian <br /> Dalam Poket Anda
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', maxWidth: '600px', margin: '0 auto 30px' }}>
            Tangkap gambar padi yang sakit, Pak Mat terus diagnos. Nasihat tradisional digabung dengan AI moden untuk hasil padi yang mantap.
          </p>
        </div>

        {/* Chat Container */}
        <div className="chat-container glass animate-fade" style={{ height: '600px', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
          <div className="chat-messages" style={{ flex: 1, overflowY: 'auto', padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {messages.map((msg, index) => (
              <div key={index} style={{ 
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '80%',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
              }}>
                <div style={{ 
                  background: msg.role === 'user' ? 'var(--primary)' : 'rgba(255,255,255,0.08)',
                  padding: '15px 20px',
                  borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                  color: 'white',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                }}>
                  {msg.imagePreview && (
                    <img src={msg.imagePreview} alt="upload" style={{ width: '100%', borderRadius: '12px', marginBottom: '10px' }} />
                  )}
                  <div className="markdown-content">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.text}
                    </ReactMarkdown>
                  </div>
                </div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                  {msg.role === 'user' ? 'Anda' : 'Pak Mat'}
                </span>
              </div>
            ))}
            {loading && (
              <div style={{ alignSelf: 'flex-start', background: 'rgba(255,255,255,0.08)', padding: '15px 20px', borderRadius: '20px 20px 20px 4px', color: 'var(--text-muted)' }}>
                Pak Mat tengah tengok sat... 🌾
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="chat-input" style={{ padding: '20px', background: 'rgba(0,0,0,0.2)', borderTop: '1px solid var(--glass-border)' }}>
            {preview && (
              <div style={{ position: 'relative', marginBottom: '15px' }}>
                <img src={preview} style={{ height: '80px', borderRadius: '12px', border: '1px solid var(--primary)' }} alt="preview" />
                <button onClick={() => {setImage(null); setPreview(null);}} style={{ position: 'absolute', top: '-10px', left: '70px', background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer' }}>×</button>
              </div>
            )}
            <div style={{ display: 'flex', gap: '10px' }}>
              <label className="btn-secondary" style={{ padding: '12px', borderRadius: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                📷
                <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
              </label>
              <input 
                type="text" 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Tanya Pak Mat pasal padi..."
                style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', borderRadius: '14px', padding: '0 20px', color: 'white', outline: 'none' }}
              />
              <button onClick={handleSend} className="btn-primary" disabled={loading}>
                Hantar
              </button>
            </div>
          </div>
        </div>

        <footer style={{ textAlign: 'center', marginTop: '60px', color: 'var(--text-muted)', fontSize: '0.9rem', padding: '20px' }}>
          &copy; 2026 PadiDoctor AI. Diperkasakan oleh Gemini 1.5 Pro.
        </footer>
      </main>
    </div>
  );
}

export default App;
