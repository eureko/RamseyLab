import { useEffect, useRef, useState } from 'react';

function App() {
  const [params, setParams] = useState({ N: 16, n: 4, m: 4, bias: 0.5 });
  const [stats, setStats] = useState({ step: 0, countR: 0, countB: 0 });
  const [showInfoModal, setShowInfoModal] = useState(false);
  
  // Stato per la visualizzazione a tutto schermo (ora conterrà la stringa SVG pura)
  const [fullscreenData, setFullscreenData] = useState(null); 
  
  const gRef = useRef(null);
  const mRef = useRef(null);
  const fileInputRef = useRef(null);
  
  const edgesRef = useRef([]);
  const nodesRef = useRef([]);
  const matrixRef = useRef([]);
  const colpevoleRef = useRef(null);
  const timerRef = useRef(null);

  const init = () => {
    clearTimeout(timerRef.current);
    const { N } = params;
    
    matrixRef.current = Array.from({ length: N }, () => Array(N).fill(-1));
    nodesRef.current = Array.from({ length: N }, (_, i) => ({
      x: 150 + 110 * Math.cos(2 * Math.PI * i / N - Math.PI / 2),
      y: 150 + 110 * Math.sin(2 * Math.PI * i / N - Math.PI / 2)
    }));

    edgesRef.current = [];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        edgesRef.current.push({ u: i, v: j, color: null, isColpevole: false });
      }
    }
    
    edgesRef.current.sort(() => Math.random() - 0.5);
    
    setStats({ step: 0, countR: 0, countB: 0 });
    colpevoleRef.current = null;
    
    draw();
  };

  const draw = (NOverride = params.N) => {
    if (!gRef.current || !mRef.current) return;
    const gCtx = gRef.current.getContext('2d');
    const mCtx = mRef.current.getContext('2d');
    const scale = 300 / (NOverride + 1);

    gCtx.fillStyle = '#ffffff';
    gCtx.fillRect(0, 0, 300, 300);
    
    edgesRef.current.forEach(e => {
      if (!e.color) return;
      gCtx.globalAlpha = colpevoleRef.current ? (e.isColpevole ? 1 : 0.2) : 0.6;
      gCtx.strokeStyle = e.color;
      gCtx.lineWidth = e.isColpevole ? 4 : 1;
      gCtx.beginPath();
      gCtx.moveTo(nodesRef.current[e.u].x, nodesRef.current[e.u].y);
      gCtx.lineTo(nodesRef.current[e.v].x, nodesRef.current[e.v].y);
      gCtx.stroke();
    });

    gCtx.globalAlpha = 1;
    gCtx.textAlign = 'center';
    gCtx.textBaseline = 'middle';
    gCtx.font = '11px "Segoe UI", sans-serif';
    
    nodesRef.current.forEach((n, i) => {
      gCtx.beginPath();
      gCtx.arc(n.x, n.y, 9, 0, 2 * Math.PI);
      gCtx.fillStyle = '#ffffff';
      gCtx.fill();
      gCtx.strokeStyle = '#cbd5e1';
      gCtx.lineWidth = 1.5;
      gCtx.stroke();
      gCtx.fillStyle = '#334155';
      gCtx.fillText(i, n.x, n.y);
    });

    mCtx.fillStyle = '#ffffff';
    mCtx.fillRect(0, 0, 300, 300);
    
    mCtx.textAlign = 'center';
    mCtx.textBaseline = 'middle';
    mCtx.font = `${Math.max(8, scale * 0.4)}px "Segoe UI", sans-serif`;

    for (let i = 0; i <= NOverride; i++) {
        for (let j = 0; j <= NOverride; j++) {
            let x = j * scale;
            let y = i * scale;
            
            if (i === 0 && j > 0) {
                mCtx.fillStyle = '#64748b';
                mCtx.fillText(j - 1, x + scale / 2, y + scale / 2);
            } else if (j === 0 && i > 0) {
                mCtx.fillStyle = '#64748b';
                mCtx.fillText(i - 1, x + scale / 2, y + scale / 2);
            } else if (i > 0 && j > 0) {
                let val = matrixRef.current[i - 1][j - 1];
                if (val !== -1) {
                    mCtx.fillStyle = val === 0 ? '#fc8181' : '#63b3ed';
                    mCtx.fillRect(x, y, scale, scale);
                }
            }
        }
    }

    if (colpevoleRef.current) {
        mCtx.strokeStyle = '#FFD700'; 
        mCtx.lineWidth = 2;
        colpevoleRef.current.forEach(e => {
            mCtx.strokeRect((e.u + 1) * scale, (e.v + 1) * scale, scale, scale);
            mCtx.strokeRect((e.v + 1) * scale, (e.u + 1) * scale, scale, scale);
        });
    }
  };

  const findClique = (color, target, NOverride = params.N) => {
    const getE = (u, v) => edgesRef.current.find(e => (e.u === u && e.v === v) || (e.u === v && e.v === u));
    const colorCode = color === 0 ? '#fc8181' : '#63b3ed';
    
    const backtrack = (current, remaining) => {
        if (current.length === target) return current;
        for (let i = 0; i < remaining.length; i++) {
            let next = remaining[i];
            if (current.every(n => {
                let e = getE(n, next);
                return e && e.color === colorCode;
            })) {
                let res = backtrack([...current, next], remaining.slice(i + 1));
                if (res) return res;
            }
        }
        return null;
    };
    return backtrack([], Array.from({length: NOverride}, (_, i) => i));
  };

  const loop = () => {
    if (colpevoleRef.current) return;
    const e = edgesRef.current.find(ed => ed.color === null);
    if (!e) return;

    const val = Math.random() < params.bias ? 0 : 1;
    e.color = val === 0 ? '#fc8181' : '#63b3ed';
    matrixRef.current[e.u][e.v] = matrixRef.current[e.v][e.u] = val;
    
    setStats(s => ({
      step: s.step + 1,
      countR: s.countR + (val === 0 ? 1 : 0),
      countB: s.countB + (val === 1 ? 1 : 0)
    }));

    let clique = findClique(0, params.n) || findClique(1, params.m);
    if (clique) {
        colpevoleRef.current = [];
        for(let i=0; i<clique.length; i++) {
            for(let j=i+1; j<clique.length; j++) {
                colpevoleRef.current.push(
                    edgesRef.current.find(ed => 
                        (ed.u===clique[i]&&ed.v===clique[j]) || (ed.u===clique[j]&&ed.v===clique[i])
                    )
                );
            }
        }
        colpevoleRef.current.forEach(ed => ed.isColpevole = true);
    }

    draw();
    
    if (!colpevoleRef.current) {
        timerRef.current = setTimeout(loop, 20); 
    }
  };

  const startSim = () => {
    init();
    loop();
  };

  const downloadMatrixJSON = () => {
    const matrixStr = "[\n    " + matrixRef.current.map(row => JSON.stringify(row)).join(",\n    ") + "\n  ]";
    const jsonString = `{\n  "N": ${params.N},\n  "step": ${stats.step},\n  "matrix": ${matrixStr}\n}`;
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `ramsey_matrix_N${params.N}_step${stats.step}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.matrix && data.N) {
          clearTimeout(timerRef.current);
          
          setParams(p => ({ ...p, N: data.N }));
          matrixRef.current = data.matrix;
          
          nodesRef.current = Array.from({ length: data.N }, (_, i) => ({
            x: 150 + 110 * Math.cos(2 * Math.PI * i / data.N - Math.PI / 2),
            y: 150 + 110 * Math.sin(2 * Math.PI * i / data.N - Math.PI / 2)
          }));
          
          edgesRef.current = [];
          let rCount = 0, bCount = 0;
          for (let i = 0; i < data.N; i++) {
            for (let j = i + 1; j < data.N; j++) {
              let val = data.matrix[i][j];
              let color = val === 0 ? '#fc8181' : (val === 1 ? '#63b3ed' : null);
              if (val === 0) rCount++;
              if (val === 1) bCount++;
              edgesRef.current.push({ u: i, v: j, color, isColpevole: false });
            }
          }
          
          setStats({ step: data.step || (rCount + bCount), countR: rCount, countB: bCount });
          
          colpevoleRef.current = null;
          let clique = findClique(0, params.n, data.N) || findClique(1, params.m, data.N);
          if (clique) {
              colpevoleRef.current = [];
              for(let i=0; i<clique.length; i++) {
                  for(let j=i+1; j<clique.length; j++) {
                      colpevoleRef.current.push(
                          edgesRef.current.find(ed => 
                              (ed.u===clique[i]&&ed.v===clique[j]) || (ed.u===clique[j]&&ed.v===clique[i])
                          )
                      );
                  }
              }
              colpevoleRef.current.forEach(ed => ed.isColpevole = true);
          }
          
          draw(data.N);
        }
      } catch (err) {
        alert("Errore: il file JSON non è formattato correttamente per la simulazione.");
      }
    };
    reader.readAsText(file);
    e.target.value = null; 
  };

  // ==========================================
  // GENERATORI VETTORIALI SVG
  // ==========================================
  const getGraphSVG = () => {
    let svg = `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" style="background:#ffffff; font-family:'Segoe UI', sans-serif;">`;
    
    // Archi
    edgesRef.current.forEach(e => {
      if (!e.color) return;
      const opacity = colpevoleRef.current ? (e.isColpevole ? 1 : 0.2) : 0.6;
      const strokeWidth = e.isColpevole ? 4 : 1;
      svg += `<line x1="${nodesRef.current[e.u].x}" y1="${nodesRef.current[e.u].y}" x2="${nodesRef.current[e.v].x}" y2="${nodesRef.current[e.v].y}" stroke="${e.color}" stroke-width="${strokeWidth}" opacity="${opacity}" />`;
    });

    // Nodi
    nodesRef.current.forEach((n, i) => {
      svg += `<circle cx="${n.x}" cy="${n.y}" r="9" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />`;
      svg += `<text x="${n.x}" y="${n.y}" text-anchor="middle" dominant-baseline="central" font-size="11px" fill="#334155">${i}</text>`;
    });

    svg += `</svg>`;
    return svg;
  };

  const getMatrixSVG = () => {
    let svg = `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" style="background:#ffffff; font-family:'Segoe UI', sans-serif;">`;
    const scale = 300 / (params.N + 1);
    const fontSize = Math.max(8, scale * 0.4);

    for (let i = 0; i <= params.N; i++) {
        for (let j = 0; j <= params.N; j++) {
            let x = j * scale;
            let y = i * scale;
            
            if (i === 0 && j > 0) {
                svg += `<text x="${x + scale/2}" y="${y + scale/2}" text-anchor="middle" dominant-baseline="central" font-size="${fontSize}px" fill="#64748b">${j - 1}</text>`;
            } else if (j === 0 && i > 0) {
                svg += `<text x="${x + scale/2}" y="${y + scale/2}" text-anchor="middle" dominant-baseline="central" font-size="${fontSize}px" fill="#64748b">${i - 1}</text>`;
            } else if (i > 0 && j > 0) {
                let val = matrixRef.current[i - 1][j - 1];
                if (val !== -1) {
                    const color = val === 0 ? '#fc8181' : '#63b3ed';
                    svg += `<rect x="${x}" y="${y}" width="${scale}" height="${scale}" fill="${color}" />`;
                }
            }
        }
    }

    if (colpevoleRef.current) {
        colpevoleRef.current.forEach(e => {
            svg += `<rect x="${(e.u + 1) * scale}" y="${(e.v + 1) * scale}" width="${scale}" height="${scale}" fill="none" stroke="#FFD700" stroke-width="2" />`;
            svg += `<rect x="${(e.v + 1) * scale}" y="${(e.u + 1) * scale}" width="${scale}" height="${scale}" fill="none" stroke="#FFD700" stroke-width="2" />`;
        });
    }

    svg += `</svg>`;
    return svg;
  };

  // Funzioni per la gestione dello Schermo Intero e Salvataggio SVG
  const openFullscreen = (type) => {
    const svgString = type === 'grafo' ? getGraphSVG() : getMatrixSVG();
    setFullscreenData({
      type,
      svg: svgString,
      title: type === 'grafo' ? 'Grafo Dinamico' : 'Matrice Adiacenza'
    });
  };

  const downloadSVG = () => {
    if (!fullscreenData) return;
    const blob = new Blob([fullscreenData.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ramsey_${fullscreenData.type}_N${params.N}_step${stats.step}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <style>{`
        html, body, #root { margin: 0 !important; padding: 0 !important; width: 100vw !important; height: 100vh !important; max-width: 100% !important; overflow: hidden !important; }
      `}</style>

      <div style={{ display: 'flex', height: '100vh', width: '100vw', margin: 0, padding: 0, fontFamily: '"Segoe UI", sans-serif', color: '#333', background: '#f4f7f6' }}>
        
        {/* SIDEBAR SINISTRA */}
        <div style={{ width: '320px', minWidth: '320px', background: '#ffffff', padding: '30px 20px', boxSizing: 'border-box', boxShadow: '4px 0 20px rgba(0,0,0,0.06)', zIndex: 10, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
          <h3 style={{ marginTop: '0', textAlign: 'center', marginBottom: '30px', color: '#2c3e50', fontSize: '22px' }}>Ramsey Lab</h3>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Numero Nodi (N): </label>
            <input type="number" value={params.N} onChange={e => setParams({...params, N: +e.target.value})} style={{ width: '100%', padding: '12px', boxSizing: 'border-box', border: '1px solid #e1e4e8', borderRadius: '12px', outline: 'none' }} />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Cricca Ricercata R(n, m):</label>
            <div style={{ display: 'flex', gap: '15px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', color: '#fc8181', fontWeight: 'bold' }}>n (Rosso):</label>
                <input type="number" value={params.n} onChange={e => setParams({...params, n: +e.target.value})} style={{ width: '100%', padding: '12px', boxSizing: 'border-box', border: '1px solid #e1e4e8', borderRadius: '12px', outline: 'none' }} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '12px', color: '#63b3ed', fontWeight: 'bold' }}>m (Blu):</label>
                <input type="number" value={params.m} onChange={e => setParams({...params, m: +e.target.value})} style={{ width: '100%', padding: '12px', boxSizing: 'border-box', border: '1px solid #e1e4e8', borderRadius: '12px', outline: 'none' }} />
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>Bilancia (Rosso ↔ Blu): </label>
            <input type="range" min="0" max="1" step="0.05" value={params.bias} onChange={e => setParams({...params, bias: +e.target.value})} style={{ width: '100%', cursor: 'pointer' }} />
            <div style={{ textAlign: 'center', fontWeight: 'bold', marginTop: '8px', fontSize: '18px', color: '#4a90e2' }}>
              {params.bias.toFixed(2)}
            </div>
          </div>
          
          <input type="file" accept=".json" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
          
          <div style={{ display: 'flex', gap: '10px', marginTop: 'auto' }}>
            <button onClick={() => fileInputRef.current.click()} style={{ padding: '16px', flex: 1, background: '#fff', color: '#4a90e2', border: '2px solid #4a90e2', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', transition: 'all 0.3s' }}>
              APRI
            </button>
            <button onClick={startSim} style={{ padding: '16px', flex: 1.5, background: '#4a90e2', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', transition: 'background 0.3s', boxShadow: '0 4px 12px rgba(74, 144, 226, 0.3)' }}>
              AVVIA NUOVA
            </button>
          </div>
        </div>

        {/* AREA DI LAVORO */}
        <div style={{ flex: 1, padding: '40px', overflowY: 'auto', position: 'relative', display: 'flex', gap: '40px', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'flex-start' }}>
          
          {/* CONTENITORE PULSANTI (Info + Download JSON) in alto a destra */}
          <div style={{ position: 'absolute', top: '25px', right: '35px', display: 'flex', gap: '15px', zIndex: 10 }}>
            <button onClick={() => setShowInfoModal(true)} title="Informazioni Teorema di Ramsey" style={{ width: '50px', height: '50px', background: '#fff', border: 'none', borderRadius: '50%', cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform 0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4a90e2" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
            </button>

            <button onClick={downloadMatrixJSON} title="Esporta Matrice in JSON" style={{ width: '50px', height: '50px', background: '#fff', border: 'none', borderRadius: '50%', cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform 0.2s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4a90e2" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            </button>
          </div>

          {/* RIQUADRO GRAFO */}
          <div style={{ position: 'relative', background: '#fff', padding: '25px', borderRadius: '20px', boxShadow: '0 8px 25px rgba(0,0,0,0.04)', textAlign: 'center', height: 'fit-content' }}>
              <button onClick={() => openFullscreen('grafo')} title="Schermo Intero (Esporta SVG)" style={{ position: 'absolute', top: '15px', right: '15px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#64748b', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onMouseEnter={e => {e.currentTarget.style.color='#4a90e2'; e.currentTarget.style.borderColor='#4a90e2'}} onMouseLeave={e => {e.currentTarget.style.color='#64748b'; e.currentTarget.style.borderColor='#e2e8f0'}}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
              </button>
              <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50' }}>Grafo Dinamico</h3>
              <div style={{ fontWeight: 'bold', marginBottom: '15px', color: '#666' }}>Passi: <span style={{color: '#333'}}>{stats.step}</span></div>
              <canvas ref={gRef} width="300" height="300" style={{ border: '1px solid #f0f0f0', borderRadius: '12px' }} />
          </div>
          
          {/* RIQUADRO MATRICE */}
          <div style={{ position: 'relative', background: '#fff', padding: '25px', borderRadius: '20px', boxShadow: '0 8px 25px rgba(0,0,0,0.04)', textAlign: 'center', height: 'fit-content' }}>
              <button onClick={() => openFullscreen('matrice')} title="Schermo Intero (Esporta SVG)" style={{ position: 'absolute', top: '15px', right: '15px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#64748b', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onMouseEnter={e => {e.currentTarget.style.color='#4a90e2'; e.currentTarget.style.borderColor='#4a90e2'}} onMouseLeave={e => {e.currentTarget.style.color='#64748b'; e.currentTarget.style.borderColor='#e2e8f0'}}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
              </button>
              <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50' }}>Matrice Adiacenza</h3>
              <div style={{ fontWeight: 'bold', marginBottom: '15px' }}>
                  <span style={{color: '#fc8181'}}>Rosso: {stats.countR}</span> 
                  <span style={{margin: '0 10px', color: '#ccc'}}>|</span> 
                  <span style={{color: '#63b3ed'}}>Blu: {stats.countB}</span>
              </div>
              <canvas ref={mRef} width="300" height="300" style={{ border: '1px solid #f0f0f0', imageRendering: 'pixelated', borderRadius: '12px' }} />
          </div>
          
        </div>
      </div>

      {/* MODALE FULLSCREEN VETTORIALE (SVG) */}
      {fullscreenData && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(8px)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 2000 }}>
          
          <div style={{ width: '100%', maxWidth: '900px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px', marginBottom: '30px' }}>
            <h2 style={{ color: '#fff', margin: 0, fontSize: '24px', fontWeight: '600' }}>{fullscreenData.title}</h2>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button onClick={downloadSVG} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#4a90e2', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', transition: 'background 0.3s' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                SALVA VETTORIALE (SVG)
              </button>
              <button onClick={() => setFullscreenData(null)} style={{ display: 'flex', alignItems: 'center', padding: '10px', background: 'rgba(255,255,255,0.1)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', transition: 'background 0.3s' }} onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.2)'} onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.1)'}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          </div>

          {/* Il contenitore che dilata l'SVG al massimo dello spazio visivo */}
          <div style={{ background: '#fff', padding: '20px', borderRadius: '20px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', width: '80vmin', height: '80vmin', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
             {/* Iniettiamo l'SVG generato testualmente e lo costringiamo ad occupare il 100% del box */}
             <div 
               dangerouslySetInnerHTML={{ __html: fullscreenData.svg }} 
               style={{ width: '100%', height: '100%' }}
             />
          </div>

        </div>
      )}

      {/* FINESTRA MODALE TEORIA RAMSEY (Popup) */}
      {showInfoModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0, 0, 0, 0.4)', backdropFilter: 'blur(3px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '35px', borderRadius: '20px', maxWidth: '540px', width: '90%', position: 'relative', boxShadow: '0 10px 40px rgba(0,0,0,0.15)', color: '#334155' }}>
            
            <button onClick={() => setShowInfoModal(false)} style={{ position: 'absolute', top: '15px', right: '15px', background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>

            <h2 style={{ marginTop: 0, color: '#2c3e50', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#4a90e2" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              Il Teorema di Ramsey
            </h2>
            
            <p style={{ lineHeight: '1.6', fontSize: '15px', marginBottom: '15px' }}>
              In teoria dei grafi, un numero di Ramsey generico, indicato con <strong>R(r, s)</strong>, rappresenta una verità profonda: <em>il disordine totale è matematicamente impossibile in sistemi sufficientemente grandi</em>.
            </p>
            
            <p style={{ lineHeight: '1.6', fontSize: '15px', marginBottom: '20px' }}>
              Nello specifico, <strong>R(r, s)</strong> è il numero <strong>minimo</strong> di nodi che un grafo deve possedere affinché, colorando i suoi collegamenti a caso, emerga inevitabilmente almeno una di queste due strutture:<br/>
              Una cricca di <strong>r</strong> nodi tutti collegati in Rosso, oppure una di <strong>s</strong> nodi tutti collegati in Blu.
            </p>

            <div style={{ marginTop: '20px', padding: '20px', background: '#f8fafc', borderRadius: '12px', borderLeft: '4px solid #4a90e2' }}>
              <strong style={{ display: 'block', marginBottom: '10px', color: '#2c3e50', fontSize: '16px' }}>
                Il tuo esperimento: R({params.n}, {params.m}) su {params.N} nodi
              </strong>
              <div style={{ fontSize: '14px', lineHeight: '1.6', color: '#475569' }}>
                {(() => {
                  const knownRamsey = {
                    "3,3": 6, "3,4": 9, "3,5": 14, "3,6": 18, "3,7": 23, "3,8": 28, "3,9": 36,
                    "4,4": 18, "4,5": 25,
                    "4,6": [36, 40], "4,7": [49, 58], "4,8": [59, 79],
                    "5,5": [43, 48], "5,6": [58, 87], "6,6": [102, 165]
                  };
                  
                  const min = Math.min(params.n, params.m);
                  const max = Math.max(params.n, params.m);
                  const R_value = knownRamsey[`${min},${max}`];

                  if (typeof R_value === 'number') {
                    return params.N >= R_value ? (
                      <>
                        In letteratura matematica è noto che <strong>R({params.n}, {params.m}) = {R_value}</strong>.<br/><br/>
                        Poiché la tua rete ha <strong>{params.N} nodi</strong> (che è $\ge$ {R_value}), <strong>il collasso della simulazione è una certezza assoluta</strong>. L'ordine emergerà per forza.
                      </>
                    ) : (
                      <>
                        In letteratura matematica è noto che <strong>R({params.n}, {params.m}) = {R_value}</strong>.<br/><br/>
                        Poiché la tua rete ha <strong>{params.N} nodi</strong> (inferiore alla soglia critica), <strong>esiste la possibilità teorica di colorare l'intero grafo senza mai far apparire l'ordine</strong>. Troverai questo fragilissimo equilibrio?
                      </>
                    );
                  } else if (Array.isArray(R_value)) {
                    const [lower, upper] = R_value;
                    if (params.N >= upper) {
                      return (
                        <>
                          Il valore esatto di <strong>R({params.n}, {params.m})</strong> è un mistero irrisolto, ma la matematica ha dimostrato che è compreso <strong>tra {lower} e {upper}</strong>.<br/><br/>
                          Poiché la tua rete ha <strong>{params.N} nodi</strong> (raggiungendo il limite massimo calcolato), <strong>il collasso della simulazione è una certezza assoluta</strong>.
                        </>
                      );
                    } else if (params.N < lower) {
                      return (
                        <>
                          Il valore esatto di <strong>R({params.n}, {params.m})</strong> è un mistero irrisolto, ma la matematica ha dimostrato che è compreso <strong>tra {lower} e {upper}</strong>.<br/><br/>
                          Poiché la tua rete ha <strong>{params.N} nodi</strong> (inferiore al limite minimo noto), <strong>esiste la possibilità teorica di colorare l'intero grafo senza mai collassare</strong>.
                        </>
                      );
                    } else {
                      return (
                        <>
                          Il valore esatto di <strong>R({params.n}, {params.m})</strong> è un mistero irrisolto, ma la matematica ha dimostrato che è compreso <strong>tra {lower} e {upper}</strong>.<br/><br/>
                          La tua rete ha <strong>{params.N} nodi</strong> e si trova esattamente in questa "Zona d'Ombra". Nessuno al mondo sa se per {params.N} nodi il collasso sia inevitabile. Se trovi una soluzione stabile, hai appena fatto una scoperta matematica!
                        </>
                      );
                    }
                  } else {
                    return (
                      <>
                        Il valore esatto e i limiti stringenti di <strong>R({params.n}, {params.m}) sono tuttora un mistero irrisolto</strong>.<br/><br/>
                        Se i tuoi <strong>{params.N} nodi</strong> superano questa soglia segreta, il collasso è certo. Se sono meno, potresti teoricamente trovare una configurazione stabile!
                      </>
                    );
                  }
                })()}
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  );
}

export default App;