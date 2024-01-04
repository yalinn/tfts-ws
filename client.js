const { io } = require("socket.io-client");
const socket = io("ws://localhost:8080");
// client-side
socket.on("connect", () => {
    console.log(socket.id); // x8WIv7-mJelg7on_ALbx
    socket.send("hello");
    socket.emit("myevent", { my: "data" });
});

socket.on("disconnect", () => {
    console.log(socket.id); // undefined
});

socket.on("message", (data) => {
    console.log({ data });
});