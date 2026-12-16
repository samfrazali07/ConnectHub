import { useState } from "react";
import ChatHeader from "../components/Chat/ChatHeader.jsx";
import ChatInput from "../components/Chat/ChatInput.jsx";
import MessageList from "../components/Chat/MessageList.jsx";
import TypingIndicator from "../components/Chat/TypingIndicator.jsx";
import Sidebar from "../components/Sidebar.jsx";
import UsernameModal from "../components/UsernameModal.jsx";
import { useSocket } from "../hooks/useSocket.js";

export default function ChatPage() {
  const {
    connectionState,
    transport,
    username,
    activeRoom,
    hasJoined,
    isJoining,
    rooms,
    onlineUsers,
    timeline,
    typingUsers,
    error,
    joinWorkspace,
    switchRoom,
    sendMessage,
    emitTyping,
    emitStopTyping,
    leaveWorkspace,
    retryConnection,
    clearError,
  } = useSocket();

  const [mobileOpen, setMobileOpen] = useState(false);

  const currentRoom = rooms.find((r) => r.name === activeRoom);
  const roomDescription =
    currentRoom?.description || "Real-time Socket.io chat room.";

  return (
    <div className="workspace">
      <Sidebar
        rooms={rooms}
        activeRoom={activeRoom}
        onlineUsers={onlineUsers}
        username={username}
        connectionState={connectionState}
        hasJoined={hasJoined}
        isJoining={isJoining}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onSelectRoom={switchRoom}
        onLeave={leaveWorkspace}
      />

      <main className="chat-main">
        <ChatHeader
          roomName={activeRoom}
          roomDescription={roomDescription}
          onlineCount={onlineUsers.length}
          connectionState={connectionState}
          transport={transport}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <MessageList
          timeline={timeline}
          currentUsername={username}
          roomName={activeRoom}
          roomDescription={roomDescription}
          isLoading={hasJoined && isJoining}
        />

        <TypingIndicator typingUsers={typingUsers} />

        <ChatInput
          roomName={activeRoom}
          connectionState={connectionState}
          hasJoined={hasJoined}
          isJoining={isJoining}
          error={error}
          onSendMessage={sendMessage}
          onTyping={emitTyping}
          onStopTyping={emitStopTyping}
          onRetryConnection={retryConnection}
          onClearError={clearError}
        />
      </main>

      {!hasJoined && (
        <UsernameModal
          rooms={rooms}
          isJoining={isJoining}
          serverError={error}
          onClearServerError={clearError}
          onJoin={joinWorkspace}
        />
      )}
    </div>
  );
}
