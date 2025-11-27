import React from 'react';
import './App.css';
import InstagramFeed from './InstagramFeed';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>School Instagram Feed</h1>
        <p>Automated display of school posts with images and captions</p>

        <div style={{ marginTop: '20px' }}>
          <InstagramFeed />
        </div>
      </header>
    </div>
  );
}

export default App;
