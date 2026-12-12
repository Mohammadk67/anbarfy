const fs = require('fs');
const path = require('path');

const backupDir = path.join(__dirname, 'backups');
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const appPath = path.join(__dirname, '..', 'public', 'app2.js');

fs.copyFileSync(appPath, path.join(backupDir, `app2.js.${ts}.bak`));
console.log(`💾 بکاپ گرفته شد`);

let app = fs.readFileSync(appPath, 'utf8');

// pattern دقیق با \r\n
const oldBlock = "          _lastError: String(err.message || err).slice(0, 200)\r\n        });\r\n      } catch (e) {}\r\n      failCount++;";

const newBlock = "          _lastError: String(err.message || err).slice(0, 200),\r\n          _lastAttempt: Date.now(),\r\n          _nextRetry: nextRetry\r\n        });\r\n      } catch (e) {}\r\n      failCount++;";

if (!app.includes(oldBlock)) {
  console.error('❌ بلوک پیدا نشد');
  // نمایش جزئیات برای دیباگ
  console.log('🔍 جستجو در خطوط 944-950:');
  const lines = app.split('\n');
  for (let i = 943; i < 951; i++) {
    console.log((i+1) + ': ' + JSON.stringify(lines[i]));
  }
  process.exit(1);
}

app = app.replace(oldBlock, newBlock);

// چک
const hasNextRetry = app.includes("_nextRetry: nextRetry");
console.log(`✅ _nextRetry اضافه شد: ${hasNextRetry}`);

fs.writeFileSync(appPath, app, 'utf8');
console.log('✅ تمام!');