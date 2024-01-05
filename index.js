const http = require('http');
var server = http.createServer();
server.listen(8080, () => {
    console.log("Server is running on port 8080");
});

const { Server } = require('socket.io');
var socket = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const myNamespace = socket.of("/my-namespace")

myNamespace.on("connection", (socket) => {
    console.log("connected to my-namespace");
    socket.emit("hello", "world");
});

myNamespace.on('connection', function (client) {
    console.log('Client connected: ' + client.id);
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
        console.log('Client has disconnected');
    });
    client.on("myevent", (data) => {
        console.log({ data });
    });
    client.on("hello", (data) => {
        console.log({ data });
    });

});