const http = require('http');
var server = http.createServer(function (req, res) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1>Hello Socket Lover!</h1>');
});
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

socket.on('connection', function (client) {

    // Create periodical which ends a message to the client every 5 seconds
    var interval = setInterval(function () {
        client.send('This is a message from the server!  ' + new Date().getTime());
    }, 5000);
    // Success!  Now listen to messages to be received
    client.on('message', function (event) {
        console.log('Received message from client!', event);
    });
    client.on('disconnect', function () {
        clearInterval(interval);
        console.log('Server has disconnected');
    });
    client.on("myevent", (data) => {
        console.log({ data });
    });
});