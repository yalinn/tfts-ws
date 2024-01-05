const { io } = require("socket.io-client");
const socket = io("ws://localhost:8080/my-namespace");
const app = require("fastify")();

app.listen({
    port: 4400,
    logger: true,
}, (err, address) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
    console.log(`Server listening at ${address}`);
});

socket.on("connect", () => {
    socket.emit("hello", { routeId: "a" });
});

let i = 0;
setInterval(() => {
    i++;
}, 10 * Math.floor(Math.random()));

socket.on("whereUat", (data) => {
    console.log({ data });
    socket.emit("hereIam", { i, ...data });
});


socket.on("disconnect", () => {
    console.log(socket.id); // undefined
});

socket.on("message", (data) => {
    console.log({ data });
});

socket.on("hello", (data) => {
    console.log({ data });
});