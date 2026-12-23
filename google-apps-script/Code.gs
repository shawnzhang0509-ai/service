/**
 * NZ Trade Hub — Google Sheet 表单接收脚本
 * 1. 全选复制到 Sheet → 扩展程序 → Apps Script
 * 2. 保存 → 部署 → 新部署 → 网页应用 → 执行身份：我 → 谁可以访问：任何人
 * 3. 编辑器里先运行 authorizeDriveAndEmail() 授权 Drive + 发信，再运行 testAppend() 测写入
 * 改过代码后：先运行 authorizeDriveAndEmail()，再 部署 → 管理部署 → 编辑（铅笔）→ 版本选「新版本」→ 部署。
 * 网址不变，不做这步不生效。最后用浏览器打开那个网址，看到三个 ✅ 就好了。
 */
const SHEET_NAME = 'Sheet1';
const NOTIFY_EMAIL = '359507210@qq.com'; // 留空 '' 则不发邮件
const NOTIFY_GMAIL_CC = '';
const UPLOAD_FOLDER_NAME = 'NZ Trade Hub Uploads';
const CHUNK_PREFIX = '_chunk_';

const HEADERS = [
  '时间', '类型', '服务类别', '姓名', '手机', '邮箱', '地址',
  '期望日期', '预算', '表单详情', '备注', '现场示意图',
];

/** 用浏览器打开部署网址就会运行：三个 ✅ 就是都好了 */
function doGet() {
  const checks = {
    '写表格': function () {
      if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME)) {
        throw new Error('找不到工作表 "' + SHEET_NAME + '"');
      }
    },
    '存照片和视频': getUploadFolder,
    '发邮件': function () {
      if (MailApp.getRemainingDailyQuota() < 1) {
        throw new Error('今天的发信次数用完了');
      }
    },
  };
  const lines = Object.keys(checks).map(function (name) {
    try {
      checks[name]();
      return '✅ ' + name;
    } catch (err) {
      return '❌ ' + name + '：' + err;
    }
  });
  return ContentService.createTextOutput(['NZ Trade Hub 表单脚本'].concat(lines).join('\n'));
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);

    if (body.action === 'videoChunk') {
      return handleVideoChunk(body);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      throw new Error('找不到工作表 "' + SHEET_NAME + '"，请改 SHEET_NAME 或新建该 tab');
    }

    const contact = body.contact || {};
    let photoUrl = '';
    let photoError = '';
    try {
      photoUrl = saveSitePhoto(body);
    } catch (err) {
      photoError = '没存上：' + err; // 照片存不上，客人的联系方式也要记下来
    }

    ensureHeaders(sheet);

    sheet.appendRow([
      body.createdAt || new Date().toISOString(),
      body.type || 'quote',
      body.category || '',
      contact.name || '',
      contact.phone || '',
      contact.email || '',
      contact.location || '',
      contact.preferredDate || '',
      contact.budget || '',
      JSON.stringify(body.fields || {}),
      contact.notes || '',
      photoUrl || photoError,
    ].map(asText));

    const emailResult = sendSubmissionEmail(body, ss.getUrl(), photoUrl || photoError);

    return ContentService
      .createTextOutput(JSON.stringify({
        ok: true,
        emailSent: emailResult.sent,
        emailError: emailResult.error,
        photoUrl: photoUrl || null,
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleVideoChunk(body) {
  const uploadId = body.uploadId;
  const chunkIndex = body.chunkIndex;
  const totalChunks = body.totalChunks;
  const folder = getUploadFolder();
  const chunkName = uploadId + CHUNK_PREFIX + chunkIndex;

  const bytes = Utilities.base64Decode(body.data);
  const chunkBlob = Utilities.newBlob(bytes, 'application/octet-stream', chunkName);
  const existing = folder.getFilesByName(chunkName);
  while (existing.hasNext()) {
    existing.next().setTrashed(true);
  }
  folder.createFile(chunkBlob);

  if (!body.isLast) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const blobs = [];
  for (var i = 0; i < totalChunks; i++) {
    var name = uploadId + CHUNK_PREFIX + i;
    var files = folder.getFilesByName(name);
    if (!files.hasNext()) {
      throw new Error('Missing chunk ' + i + ' for upload ' + uploadId);
    }
    blobs.push(files.next().getBlob());
  }

  var allBytes = [];
  for (var j = 0; j < blobs.length; j++) {
    var chunkBytes = blobs[j].getBytes();
    for (var k = 0; k < chunkBytes.length; k++) {
      allBytes.push(chunkBytes[k]);
    }
  }

  var fileName = body.fileName || (uploadId + '.mp4');
  var finalBlob = Utilities.newBlob(allBytes, body.mimeType || 'video/mp4', fileName);
  var file = folder.createFile(finalBlob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  for (var m = 0; m < totalChunks; m++) {
    var cleanup = folder.getFilesByName(uploadId + CHUNK_PREFIX + m);
    while (cleanup.hasNext()) {
      cleanup.next().setTrashed(true);
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, url: file.getUrl() }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** 前面加 '，Sheet 就当文字存：手机号开头的 0 不会丢，别人填的 = 也不会变成公式 */
function asText(value) {
  return /^([=+\-@]|0\d)/.test(value) ? "'" + value : value;
}

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    return;
  }
  const existing = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  if (existing.indexOf('现场示意图') === -1) {
    sheet.getRange(1, existing.length + 1).setValue('现场示意图');
  }
}

function getUploadFolder() {
  const folders = DriveApp.getFoldersByName(UPLOAD_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(UPLOAD_FOLDER_NAME);
}

function saveSitePhoto(body) {
  const photo = body.sitePhoto;
  if (!photo) {
    return '';
  }

  if (photo.url) {
    return photo.url;
  }

  if (!photo.base64) {
    return '';
  }

  const category = body.category || 'quote';
  const contact = body.contact || {};
  const namePart = (contact.name || 'customer').replace(/[^\w\u4e00-\u9fff-]+/g, '_').slice(0, 30);
  const ext = (photo.mimeType || '').indexOf('video/') === 0
    ? (photo.fileName || '').split('.').pop() || 'mp4'
    : 'jpg';
  const fileName = photo.fileName || (category + '-' + namePart + '.' + ext);

  const bytes = Utilities.base64Decode(photo.base64);
  const blob = Utilities.newBlob(bytes, photo.mimeType || 'image/jpeg', fileName);
  const file = getUploadFolder().createFile(blob);
  // 客人的照片要转给师傅看，有链接就能打开；师傅的执照不公开，只有这个 Google 账号能看
  if (body.type !== 'provider') {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  }
  return file.getUrl();
}

function sendSubmissionEmail(body, sheetUrl, photoUrl) {
  if (!NOTIFY_EMAIL) {
    return { sent: false, error: 'NOTIFY_EMAIL 未设置' };
  }

  const contact = body.contact || {};
  const category = body.category || 'unknown';
  const type = body.type || 'quote';
  const subject = '[NZ Trade Hub] 新' + (type === 'provider' ? '服务商申请' : '报价') + ' · ' + category;

  const plainBody = [
    '新提交提醒',
    '类型: ' + type,
    '服务类别: ' + category,
    '姓名: ' + (contact.name || '-'),
    '手机: ' + (contact.phone || '-'),
    '邮箱: ' + (contact.email || '-'),
    '地址: ' + (contact.location || '-'),
    '期望日期: ' + (contact.preferredDate || '-'),
    '预算: ' + (contact.budget || '-'),
    '备注: ' + (contact.notes || '-'),
    '表单详情: ' + JSON.stringify(body.fields || {}),
    '现场示意图/视频: ' + (photoUrl || '（未上传）'),
    'Sheet: ' + sheetUrl,
  ].join('\n');

  try {
    const options = {
      to: NOTIFY_EMAIL,
      subject: subject,
      body: plainBody,
    };
    if (NOTIFY_GMAIL_CC) {
      options.cc = NOTIFY_GMAIL_CC;
    }
    MailApp.sendEmail(options);
    return { sent: true, error: null };
  } catch (mailErr) {
    return { sent: false, error: String(mailErr) };
  }
}

/** 授权 Drive 写入 + 发信（首次部署后运行一次） */
function authorizeDriveAndEmail() {
  getUploadFolder();
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: '[NZ Trade Hub] 授权测试',
    body: '如果你收到这封邮件，说明发信权限已 OK。',
  });
}

function authorizeEmail() {
  authorizeDriveAndEmail();
}

function testEmail() {
  const result = sendSubmissionEmail(
    {
      type: 'quote',
      category: 'test',
      fields: { note: 'testEmail() 邮件测试' },
      contact: {
        name: '邮件测试',
        phone: '021000000',
        location: 'Auckland',
      },
    },
    SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    ''
  );
  Logger.log(result);
  return result;
}

function testAppend() {
  const output = doPost({
    postData: {
      contents: JSON.stringify({
        type: 'quote',
        category: 'fence',
        createdAt: new Date().toISOString(),
        fields: { fenceType: 'Wooden', serviceType: 'New Install' },
        contact: {
          name: 'Test',
          phone: '021000000',
          email: 'test@example.com',
          location: 'Auckland',
        },
      }),
    },
  });
  Logger.log(output.getContent());
}
