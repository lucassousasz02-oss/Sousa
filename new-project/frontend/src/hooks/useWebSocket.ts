import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3000'

export function useWebSocket(): Socket | null {
  const [socket, setSocket] = useState<Socket | null>(null)

  useEffect(() => {
    const newSocket = io(WS_URL, {
      transports: ['websocket'],
    })

    newSocket.on('connect', () => {
      console.log('WebSocket conectado')
    })

    newSocket.on('disconnect', () => {
      console.log('WebSocket desconectado')
    })

    setSocket(newSocket)

    return () => {
      newSocket.close()
    }
  }, [])

  return socket
}
