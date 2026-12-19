import os as _o,sys as _s;_s.path.insert(0,_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..'));from kws import KR,KT,KFIX,KL,KLG,KOUT
# writes login/ and register/ index.html (same markup, different starting mode) into the kloze repo
import sys
R=(KR)
EYE='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="eye-open" d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle class="eye-open" cx="12" cy="12" r="3"/><path class="eye-shut" d="M3 3l18 18M10.6 5.7A10.4 10.4 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17.3 17.3 0 0 1-3.2 3.9M6.5 6.9C3.8 8.7 2 12 2 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9"/></svg>'
def page(mode):
    reg = mode=='register'
    return f'''<!doctype html>
<html lang="th" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{'สมัครสมาชิก' if reg else 'เข้าสู่ระบบ'} · Kloze</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#E4F1F3">
<link rel="icon" href="/site/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site/site.css">
<link rel="stylesheet" href="/site/login-city.css">
<script src="/site/boot.js"></script>
</head>
<body class="lc-body" data-mode="{mode}">
<div class="lc-stage" id="lc-stage" aria-hidden="true"><div class="lc-haze"></div></div>
<header class="lc-top">
  <a class="lc-pill lc-back" href="/"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>กลับหน้าแรก</a>
  <button type="button" class="lc-pill lc-motion" id="lc-motion" aria-pressed="false"><svg class="ic-pause" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.4"/><rect x="14" y="5" width="4" height="14" rx="1.4"/></svg><svg class="ic-play" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg><span id="lc-motion-t">หยุดการเคลื่อนไหว</span></button>
</header>
<main id="main" class="lc-main">
  <div class="lc-wrap" id="lc-wrap">
    <div class="lc-bird" id="lc-bird" aria-hidden="true"></div>
    <section class="lc-card" id="lc-card" aria-labelledby="h-auth">
      <a class="brand lc-brand" href="/" aria-label="Kloze หน้าแรก">Kloze<i></i></a>
      <h1 id="h-auth"><span class="lc-sw" data-k="title">{'สมัครสมาชิก' if reg else 'เข้าสู่ระบบ'}</span></h1>
      <p class="auth-sub"><span class="lc-sw" data-k="sub">{'สร้างบัญชีเพื่อซิงก์ข้อมูลข้ามเครื่องในอนาคต' if reg else 'เข้าสู่ระบบเพื่อใช้งานข้อมูลของคุณบนทุกเครื่องในอนาคต'}</span></p>
      <div class="auth-notice" id="auth-notice" role="note"><strong>ระบบบัญชียังไม่เปิดใช้งาน</strong> พิมพ์ในช่องได้ แต่ยังเข้าสู่ระบบไม่ได้ ไม่มีข้อมูลใดถูกบันทึกหรือส่งออกจากหน้านี้</div>
      <form id="auth-form" data-mode="{mode}" novalidate>
        <div class="lc-row reg-only"><div class="lc-in"><label for="f-name">ชื่อที่แสดง</label><input id="f-name" name="name" type="text" autocomplete="name" tabindex="{0 if reg else -1}"></div></div>
        <div class="lc-row"><div class="lc-in"><label for="f-email">อีเมล</label><input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="name@example.com"></div></div>
        <div class="lc-row"><div class="lc-in"><label for="f-pw">รหัสผ่าน</label><div class="lc-pw"><input id="f-pw" name="password" type="password" autocomplete="{'new-password' if reg else 'current-password'}"><button type="button" class="lc-eye" id="lc-eye" aria-label="แสดงรหัสผ่าน" aria-pressed="false">{EYE}</button></div></div></div>
        <div class="lc-row reg-only"><div class="lc-in"><label for="f-pw2">ยืนยันรหัสผ่าน</label><input id="f-pw2" name="confirm" type="password" autocomplete="new-password" tabindex="{0 if reg else -1}"></div></div>
        <button class="btn btn-p auth-btn" id="auth-submit" type="submit"><span class="lc-sw" data-k="submit">{'สมัครสมาชิก' if reg else 'เข้าสู่ระบบ'}</span></button>
        <p class="auth-msg" id="auth-msg" role="status" aria-live="polite"></p>
      </form>
      <p class="lc-alt"><a class="lc-forgot" href="/forgot/">ลืมรหัสผ่าน?</a><a class="lc-switch" id="lc-switch" href="{'/login/' if reg else '/register/'}" data-to="{'login' if reg else 'register'}"><span class="lc-sw" data-k="alt">{'มีบัญชีอยู่แล้ว? เข้าสู่ระบบ' if reg else 'ยังไม่มีบัญชี? สมัครสมาชิก'}</span></a></p>
      <div class="lc-trial"><span>ไม่ต้องมีบัญชีก็ใช้ได้ ข้อมูลเก็บในเบราว์เซอร์ของคุณ</span><a class="btn btn-s" href="/app/">เปิดโปรแกรมทดลอง</a></div>
    </section>
  </div>
</main>
<script src="/site/config.js"></script>
<script src="/site/auth.js"></script>
<script src="/site/cloud.js"></script>
<script src="/site/auth-page.js"></script>
<script src="/site/auth-ui.js"></script>
<script src="/site/mascot.js"></script>
<script src="/site/city.js"></script>
</body>
</html>
'''
for m,d in (('login','login'),('register','register')):
    open(f'{R}/{d}/index.html','w').write(page(m))
print('ok')
