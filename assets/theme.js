/* 在页面显示之前先定好主题，避免闪烁 */
document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') || 'light');
