const express = require('express');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const app = express();
const PORT = 3000;

// MongoDB Connection
mongoose.connect('mongodb://127.0.0.1:27017/MT2_DB')
    .then(() => console.log('MongoDB Connected Successfully'))
    .catch(err => console.log('MongoDB Error:', err));

// Home Page
app.get('/', (req, res) => {
    fs.readFile(path.join(__dirname, 'public', 'index.html'), 'utf8', (err, data) => {
        if (err) return res.status(500).send('Error loading Home page');
        res.send(data);
    });
});

// About Page
app.get('/about', (req, res) => {
    fs.readFile(path.join(__dirname, 'public', 'about.html'), 'utf8', (err, data) => {
        if (err) return res.status(500).send('Error loading About page');
        res.send(data);
    });
});

// Contact Page
app.get('/contact', (req, res) => {
    fs.readFile(path.join(__dirname, 'public', 'contact.html'), 'utf8', (err, data) => {
        if (err) return res.status(500).send('Error loading Contact page');
        res.send(data);
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
