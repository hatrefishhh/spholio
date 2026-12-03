const messages = {
  success: ['連接成功，請返回 Spholio', 'Spotify 授權流程已完成。請手動返回 Expo Go，讓 Spholio 更新連結狀態。'],
  cancelled: ['你已取消 Spotify 授權', '帳號尚未完成本次連結。你可以返回 Spholio 再試一次。'],
  invalid: ['連結已過期或已使用', '請返回 Spholio，重新點選「連結 Spotify 帳號」。'],
  failed: ['暫時無法完成連結', '請返回 Spholio 更新狀態，或稍後重新連結。'],
  'already-linked': ['此 Spotify 帳號已連結其他帳號', '請使用另一個 Spotify 帳號，或聯絡 Spholio 管理者確認既有綁定。'],
};
const status = new URLSearchParams(location.search).get('status');
if (Object.hasOwn(messages, status)) {
  document.getElementById('title').textContent = messages[status][0];
  document.getElementById('message').textContent = messages[status][1];
}
// Never display arbitrary query content, codes, identifiers, or tokens.
history.replaceState(null, '', location.pathname);
