const Y = require('yjs');
// const { WebsocketProvider } = require('y-websocket/bin/utils');

const ydoc = new Y.Doc();

const setupWSConnection = (conn, req, docName = 'monaco') => {
  conn.binaryType = 'arraybuffer';
  
  const doc = ydoc;
  
  // Send initial document state
  const sendInitialState = () => {
    const stateVector = Y.encodeStateVector(doc);
    const update = Y.encodeStateAsUpdate(doc, stateVector);
    if (conn.readyState === 1) {
      conn.send(update);
    }
  };

  // Handle incoming messages
  conn.on('message', (message) => {
    try {
      if (message instanceof ArrayBuffer || message instanceof Buffer) {
        // This is a Yjs sync message
        Y.applyUpdate(doc, new Uint8Array(message));
      } else {
        // Try to parse as JSON
        const messageData = JSON.parse(message);
        if (messageData.type === 'sync') {
          sendInitialState();
        }
      }
    } catch (e) {
      console.error('Failed to process message:', e);
    }
  });

  // Send current state to new client
  sendInitialState();

  // Broadcast updates to all clients
  const updateHandler = (update, origin) => {
    if (origin !== conn) {
      if (conn.readyState === 1) {
        conn.send(update);
      }
    }
  };

  doc.on('update', updateHandler);

  // Cleanup on disconnect
  conn.on('close', () => {
    doc.off('update', updateHandler);
    console.log('Client disconnected from Yjs');
  });

  console.log('Client connected to Yjs');
};

module.exports = {
  ydoc,
  setupWSConnection
};
