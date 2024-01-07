const { io } = require("socket.io-client");
const socket = io("ws://localhost:8080/my-namespace");
const app = require("fastify")();

app.listen({
    port: 44022,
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

function interval() {
    setTimeout(() => {
        i++;
        interval()
    }, 500 + Math.floor(Math.random() * 500));
}
interval()

socket.on("whereUat", (data) => {
    console.log({ data });
    socket.emit("hereIam", { i, ...data, driverId: socket.id });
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