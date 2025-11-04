const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const SERIAL_PORT = 'COM5'; // Force COM5
const BAUD_RATE = 115200;

// Serve static files
app.use(express.static('public'));

// Open serial port
const port = new SerialPort({ 
  path: SERIAL_PORT, 
  baudRate: BAUD_RATE 
}, (err) => {
  if (err) {
    console.error('Error opening serial port:', err.message);
    process.exit(1);
  }
  console.log(`Using serial port: ${SERIAL_PORT}`);
  console.log('Serial port opened');
});

const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

// Read data from Arduino
parser.on('data', (line) => {
  console.log('Arduino:', line.trim());
  
  try {
    const data = JSON.parse(line.trim());
    io.emit('status', data);
  } catch (e) {
    // Ignore non-JSON lines
  }
});

// Handle socket.io connections
io.on('connection', (socket) => {
  console.log('Client connected');
  
  // Send initial data
  if (port.isOpen) {
    port.write('READ\n');
  }
  
  socket.on('set', (cmd) => {
    if (cmd === 'ON' || cmd === 'OFF' || cmd === 'AUTO') {
      port.write(cmd + '\n');
    }
  });
  
  socket.on('read', () => {
    port.write('READ\n');
  });
  
  socket.on('setThreshold', (value) => {
    port.write(`THRESHOLD:${value}\n`);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});