import { useEffect, useState, useRef } from 'react';

export default function Chat({ user, onLogout }) {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const ws = useRef(null);
  const messagesEndRef = useRef(null);
  const [lastMessages, setLastMessages] = useState({});

  const formatShortTime = (ts) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch all users
  useEffect(() => {
    let active = true;
    async function fetchUsers() {
      try {
        const res = await fetch('http://localhost:8000/api/chat/users', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        const data = await res.json();
        if (active && Array.isArray(data)) {
          setUsers(data.filter((u) => u.id !== user?.id));
        }
      } catch (err) {
        console.error('Failed to fetch users:', err);
      }
    }
    fetchUsers();
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Handle room selection/creation
  useEffect(() => {
    if (!selectedUser) return;

    let active = true;
    async function getRoom() {
      try {
        const res = await fetch('http://localhost:8000/api/chat/rooms/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ target_user_id: selectedUser.id }),
        });
        const data = await res.json();
        if (active && data?.room_id) {
          setRoomId(data.room_id);
        }
      } catch (err) {
        console.error('Failed to get room:', err);
      }
    }
    getRoom();
    return () => {
      active = false;
    };
  }, [selectedUser]);

  // Handle WebSocket and history when roomId changes
  useEffect(() => {
    if (!roomId) return;

    let active = true;
    setMessages([]);

    async function loadMessages() {
      try {
        const res = await fetch(`http://localhost:8000/api/chat/messages/${roomId}/`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        const data = await res.json();
        if (active && Array.isArray(data)) {
          setMessages(data);
        }
        const targetId = selectedUser?.id;
        if (active && Array.isArray(data) && data.length > 0 && targetId) {
          const latest = data[data.length - 1];
          setLastMessages((prev) => ({
            ...prev,
            [targetId]: {
              content: latest.content,
              timestamp: latest.timestamp,
              isSent: latest.sender === user?.id,
            },
          }));
        }
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
    }
    loadMessages();

    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }

    const socket = new WebSocket(
      `ws://localhost:8000/ws/chat/${roomId}/?token=${localStorage.getItem('token')}`
    );
    ws.current = socket;

    socket.onopen = () => console.log('WebSocket Connected to room:', roomId);
    socket.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        setMessages((prev) => [...prev, msg]);
        if (selectedUser?.id) {
          setLastMessages((prev) => ({
            ...prev,
            [selectedUser.id]: {
              content: msg.content,
              timestamp: msg.timestamp,
              isSent: msg.sender === user?.id,
            },
          }));
        }
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err);
      }
    };
    socket.onerror = (e) => console.error('WebSocket Error:', e);
    socket.onclose = (e) => console.log('WebSocket Closed:', e);

    return () => {
      active = false;
      socket.close();
      if (ws.current === socket) {
        ws.current = null;
      }
    };
  }, [roomId, selectedUser?.id, user?.id]);

  useEffect(scrollToBottom, [messages]);

  function sendMessage() {
    const trimmed = text.trim();
    if (trimmed && ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          content: trimmed,
          sender: user?.id,
        })
      );
      setText('');
    }
  }

  const filteredUsers = users.filter(
    (u) =>
      (u.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.phone && String(u.phone).includes(searchQuery))
  );

  const getInitial = (name) => (name ? name[0].toUpperCase() : '?');

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <header className="sidebar-header">
          <h3>Messages</h3>
          <button className="logout-button" onClick={onLogout}>
            Logout
          </button>
        </header>

        <div className="search-box">
          <input
            type="text"
            className="search-input"
            placeholder="Search users or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="user-list">
          {filteredUsers.map((u) => {
            const preview = lastMessages[u.id] || (
              u.last_message
                ? {
                  content:
                    typeof u.last_message === 'object'
                      ? u.last_message.content
                      : u.last_message,
                  timestamp:
                    u.last_message_time ||
                    (typeof u.last_message === 'object' ? u.last_message.timestamp : ''),
                  isSent:
                    typeof u.last_message === 'object'
                      ? Boolean(u.last_message.is_sent)
                      : false,
                }
                : null
            );

            return (
              <div
                key={u.id}
                className={`user-item ${selectedUser?.id === u.id ? 'active' : ''}`}
                onClick={() => setSelectedUser(u)}
              >
                <div className="avatar-wrapper">
                  <div className="avatar">{getInitial(u.username)}</div>
                  <span className="status-dot" />
                </div>
                <div className="user-info-simple">
                  <div className="user-row-top">
                    <span className="username">{u.username}</span>
                    {preview?.timestamp && (
                      <span className="user-row-time">{formatShortTime(preview.timestamp)}</span>
                    )}
                  </div>
                  <span className="phone-muted">
                    {preview
                      ? `${preview.isSent ? 'You: ' : ''}${preview.content}`
                      : u.phone}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <div className="avatar">{getInitial(user?.username)}</div>
          <div className="user-info-simple">
            <span className="username">{user?.username}</span>
            <span className="phone-muted">Logged in</span>
          </div>
        </div>
      </aside>

      <main className="chat-main">
        {selectedUser ? (
          <div className="chat-container">
            <header className="chat-header">
              <div className="chat-header-left">
                <div className="avatar-wrapper">
                  <div className="avatar">{getInitial(selectedUser.username)}</div>
                  <span className="status-dot" />
                </div>
                <div className="user-info">
                  <span className="user-name">{selectedUser.username}</span>
                  <span className="user-status">Active now</span>
                </div>
              </div>
            </header>

            <div className="messages-list">
              {messages.length === 0 ? (
                <div className="empty-messages">
                  No messages yet. Say hello to {selectedUser.username}!
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isSent = msg.sender === user?.id;
                  const senderInitial = isSent
                    ? getInitial(user?.username)
                    : getInitial(selectedUser.username);

                  return (
                    <div
                      key={msg.id ?? idx}
                      className={`message-wrapper ${isSent ? 'sent' : 'received'}`}
                    >
                      <div className="message-avatar">{senderInitial}</div>
                      <div className="message-content">
                        <div className="message-text">{msg.content}</div>
                        <div className="message-time">
                          {msg.timestamp
                            ? new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                            : 'Just now'}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-area">
              <input
                className="message-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                placeholder={`Message ${selectedUser.username}...`}
              />
              <button
                className="send-button"
                onClick={sendMessage}
                disabled={!text.trim()}
                title="Send message"
              >
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path fill="currentColor" d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="no-chat-selected">
            <div className="welcome-icon">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <h2>Welcome, {user?.username}</h2>
            <p>Choose a contact from the left sidebar to start a real-time conversation.</p>
          </div>
        )}
      </main>
    </div>
  );
}