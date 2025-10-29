const { io } = require("socket.io-client");

const token = "<BOB_JWT>";
const socket = io("http://localhost:4000", {
    auth: { token }
});

socket.on("connect", () => console.log("Bob connected:", socket.id));

socket.on("receive_message", (msg) => {
    console.log("Bob got:", msg);
});

socket.on("presence:update", (p) => console.log("Presence:", p));

// Send a message after connection
socket.on("connect", () => {
    setTimeout(() => {
        socket.emit("send_message", { toUserId: "<ALICE_USER_ID>", content: "Hey Alice!" }, (ack) => {
            console.log("Ack from server:", ack);
        });
    }, 2000);
});
