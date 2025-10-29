const { io } = require("socket.io-client");

const token = "<ALICE_JWT>";
const socket = io("http://localhost:4000", {
    auth: { token }
});

socket.on("connect", () => {
    console.log("Alice connected:", socket.id);
});

socket.on("receive_message", (msg) => {
    console.log("Alice got message:", msg);
});

socket.on("presence:update", (p) => console.log("Presence:", p));
