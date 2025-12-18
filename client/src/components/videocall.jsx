/* eslint-disable react/prop-types */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-unused-vars */
import React, { useEffect, useRef } from "react";
import io from "socket.io-client";
import Peer from "peerjs";

export default function VideoCall({ roomId }) {
    const myVideo = useRef();
    const videoGrid = useRef();
    const peers = useRef({});
    const socket = useRef();

    const addVideoStream = (video, stream) => {
        video.srcObject = stream;
        video.playsInline = true;
        video.autoplay = true;
        if (videoGrid.current) videoGrid.current.appendChild(video);
    };

    const connectedToNewUser = (userId, stream, myPeer) => {
        const call = myPeer.call(userId, stream);
        const video = document.createElement("video");
        call.on("stream", userVideoStream => {
            addVideoStream(video, userVideoStream);
        });
        call.on("close", () => {
            video.remove();
        });
        peers.current[userId] = call;
    };

    const disconnectedToNewUser = (userId) => {
        if (peers.current[userId]) {
            peers.current[userId].close();
            delete peers.current[userId];
        }
    };

    useEffect(() => {
        socket.current = io("http://localhost:3000");

        const myPeer = new Peer(undefined, {
            host: "/",
            port: 3000
        });

        myPeer.on("open", id => {
            socket.current.emit("join-room", roomId, id);
        });

        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then(stream => {
                if (myVideo.current) {
                    myVideo.current.srcObject = stream;
                    myVideo.current.muted = true;
                    myVideo.current.playsInline = true;
                    myVideo.current.autoplay = true;
                    myVideo.current.play().catch(() => {});
                }

                myPeer.on("call", call => {
                    call.answer(stream)
                    const video = document.createElement("video");
                    call.on("stream", userVideoStream => {
                        addVideoStream(video, userVideoStream);
                    });
                    call.on("close", () => {
                        video.remove();
                    });
                    peers.current[call.peer] = call;
                });

                socket.current.on("user-connected", userId => {
                    connectedToNewUser(userId, stream, myPeer);
                });

                socket.current.on("user-disconnected", userId => {
                    disconnectedToNewUser(userId);
                });
            })
            .catch(err => {
                console.error("Error getting user media:", err);
            });

        return () => {
            if (socket.current) socket.current.disconnect();
            try { myPeer.destroy(); } catch (e) {
                console.error(`Error has been appeared: ${e}`)
            }
            Object.values(peers.current).forEach(call => { try { call.close(); } catch (e) {
                console.error(`Error has been appeared: ${e}`)
            } });
        };
    }, [roomId]);

    return (
        <div>
            <div ref={videoGrid} id="video-grid" />
            <video ref={myVideo} muted />
        </div>
    );
}