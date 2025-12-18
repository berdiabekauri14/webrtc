const express = require("express")
const http = require("http")
const { Server } = require("socket.io")
const { v4: uuidv4 } = require("uuid")

const app = express()
const server = http.createServer(app)
const io = new Server(server)


app.get("/", (req, res) => {
    console.log("/")
    res.redirect(`/${uuidv4}`)
})

app.use(express.static("public"))

app.get("/:room", (req, res) => {
    console.log("/:room")
    res.sendFile(__dirname + "/public/index.html")
})

io.on("connection", (socket) => {
    socket.on("join-room", (roomId, userId) => {
        socket.join(roomId)
        socket.to(roomId).emit("user-connected", userId)
    })
    
    socket.on("disconnect", (roomId, userId) => {
        socket.to(roomId).emit("user-disconnected", userId)
    })
})

server.listen(3000, () => {
    console.log("Server is listening on PORT 3000")
})