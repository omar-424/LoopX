import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { installEnglishValidation } from './utils/englishValidation';

installEnglishValidation();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
