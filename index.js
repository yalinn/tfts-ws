const http = require('http');
var server = http.createServer();
server.listen(8081, () => {
    console.log("Server is running on port 8080");
});

const { Server } = require('socket.io');
var socket = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});
const sockets = new Map();
const routes = new Map();

const myNamespace = socket.of("/my-namespace");
const ogiSocket = socket.of("/locations");

const ogiSockets = new Map();

ogiSocket.on("connection", (client) => {
    console.log("connected to ogiSocket");
    ogiSockets.set(client.id, client);
    ogiSocket.emit("hello", { id: client.id });
    client.on("hello", (data) => {
        if (!data || !data.type) return;
        client.type = data.type;
        ogiSockets.set(client.id, client);
    });
    client.on("disconnect", () => {
        if (ogiSockets.has(client.id)) {
            ogiSockets.delete(client.id);
        }
    });
    client.on("whereUat", (data) => {
        ogiSockets.entries().filter((socket) => socket.type === "driver").forEach((socket) => {
            socket.emit("whereUat", { ...data, id: client.id });
        });
    });
    client.on("hereIam", (data) => {
        ogiSockets.get(data?.id)?.emit("hereIam", { ...data, date: new Date().getTime() });
    });
});

myNamespace.on("connection", (socket) => {
    console.log("connected to my-namespace");
});

myNamespace.on('connection', function (client) {
    console.log('Client connected: ' + client.id);
    sockets.set(client.id, client);
    // Create periodical which ends a message to the client every 5 seconds
    var interval = setInterval(function () {
        client.emit('foo', { date: new Date().getTime() });
    }, 1000);
    // Success!  Now listen to messages to be received
    client.on('message', function (event) {
        console.log('Received message from client!', event);
    });
    client.on('disconnect', function () {
        clearInterval(interval);
        console.log('Client has disconnected: ' + client.id);
        let sock = sockets.get(client.id);
        if (sock && sock.routeId) {
            routes.get(sock.routeId)?.splice(routes.get(sock.routeId)?.indexOf(sock), 1);
            sockets.delete(client.id);
        }
    });

    client.on("hello", (data) => {
        if (data.routeId) {
            client.routeId = data.routeId;
            rts = routes.get(data.routeId) || [];
            rts.push(client);
            routes.set(data.routeId, rts);
            sockets.set(client.id, client);
        }
    });
    client.on("hereIam", (data) => {
        console.log({ data });
        sockets.get(data?.id)?.emit("hereIam", { ...data, date: new Date().getTime() });
    });
    client.on("whereUat", (data) => {
        routes.get(data?.routeId)?.forEach((socket) => {
            console.log({ idR: socket.id })
            socket.emit("whereUat", data);
        });
    });
});