import { Component, inject, signal, HostListener, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, LoginRequest } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  styles: [`
:host,.tsx-landing{display:block}
.tsx-landing{--teal:#11BCC9;--teal-600:#0E9FAB;--teal-700:#0B838D;--teal-50:#E7F8FA;--teal-100:#CFF1F4;--carbon:#16202A;--ink:#0C151C;--ink-2:#101D26;--slate:#566571;--slate-2:#7C8893;--line:#E5EBEE;--line-2:#D7E0E4;--bg:#FFFFFF;--bg-2:#F5F8F9;--bg-3:#EDF3F4;--white:#FFFFFF;--r-sm:10px;--r:16px;--r-lg:24px;--r-xl:34px;--shadow-sm:0 1px 2px rgba(16,29,38,.06),0 1px 3px rgba(16,29,38,.05);--shadow:0 6px 24px -8px rgba(16,29,38,.14),0 2px 8px -2px rgba(16,29,38,.06);--shadow-lg:0 30px 70px -28px rgba(11,131,141,.32),0 12px 32px -16px rgba(16,29,38,.18);--maxw:1200px;--ease:cubic-bezier(.22,.61,.36,1)}
.tsx-landing *{box-sizing:border-box}
.tsx-landing body,html{scroll-behavior:smooth}
.tsx-landing{font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:var(--carbon);background:var(--bg);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;line-height:1.6;font-size:17px;--font-primary:"Plus Jakarta Sans",system-ui,sans-serif}
.tsx-landing h1,.tsx-landing h2,.tsx-landing h3,.tsx-landing h4{font-family:"Space Grotesk",system-ui,sans-serif;font-weight:600;line-height:1.08;margin:0;letter-spacing:-.02em;color:var(--carbon)}
.tsx-landing p{margin:0}
.tsx-landing a{color:inherit;text-decoration:none}
.tsx-landing img{max-width:100%;display:block}
.tsx-landing ul{margin:0;padding:0;list-style:none}
.tsx-landing section{position:relative}
.tsx-landing .wrap{max-width:var(--maxw);margin:0 auto;padding:0 28px}
.tsx-landing .eyebrow{display:inline-flex;align-items:center;gap:8px;font-family:"Space Grotesk",sans-serif;font-size:13px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--teal-700)}
.tsx-landing .eyebrow::before{content:"";width:22px;height:2px;background:var(--teal);border-radius:2px}
.tsx-landing .muted{color:var(--slate)}
.tsx-landing .btn{--bg:var(--teal);--fg:#04282B;display:inline-flex;align-items:center;justify-content:center;gap:9px;font-family:"Space Grotesk",sans-serif;font-weight:600;font-size:16px;padding:14px 24px;border-radius:999px;border:1px solid transparent;background:var(--bg);color:var(--fg);cursor:pointer;transition:transform .25s var(--ease),box-shadow .25s var(--ease),background .2s;white-space:nowrap;line-height:1}
.tsx-landing .btn svg{width:18px;height:18px}
.tsx-landing .btn-primary{box-shadow:0 10px 26px -10px rgba(17,188,201,.7)}
.tsx-landing .btn-primary:hover{transform:translateY(-2px);box-shadow:0 16px 34px -12px rgba(17,188,201,.75);background:var(--teal-600)}
.tsx-landing .btn-ghost{background:transparent;color:var(--carbon);border-color:var(--line-2)}
.tsx-landing .btn-ghost:hover{border-color:var(--teal);color:var(--teal-700);transform:translateY(-2px)}
.tsx-landing .btn-wa{background:#25D366;color:#063620}
.tsx-landing .btn-wa:hover{transform:translateY(-2px);background:#1fb858}
.tsx-landing .btn-lg{padding:17px 30px;font-size:17px}
.tsx-landing .btn-block{width:100%}
.tsx-landing .site-header{position:sticky;top:0;z-index:60;background:rgba(255,255,255,.82);backdrop-filter:saturate(150%) blur(14px);border-bottom:1px solid transparent;transition:border-color .3s,box-shadow .3s,background .3s}
.tsx-landing .site-header.scrolled{border-color:var(--line);box-shadow:0 1px 0 rgba(16,29,38,.03),0 8px 30px -22px rgba(16,29,38,.5)}
.tsx-landing .nav{display:flex;align-items:center;gap:28px;height:74px}
.tsx-landing .brand{display:flex;align-items:center;gap:10px;flex-shrink:0}
.tsx-landing .brand img{height:34px;width:auto}
.tsx-landing .nav-links{display:flex;align-items:center;gap:4px;margin-left:8px}
.tsx-landing .nav-links a{font-size:15px;font-weight:500;color:var(--slate);padding:9px 14px;border-radius:10px;transition:color .2s,background .2s}
.tsx-landing .nav-links a:hover{color:var(--carbon);background:var(--bg-2)}
.tsx-landing .nav-right{margin-left:auto;display:flex;align-items:center;gap:12px}
.tsx-landing .lang-toggle{display:inline-flex;background:var(--bg-2);border:1px solid var(--line);border-radius:999px;padding:3px}
.tsx-landing .lang-toggle button{font-family:"Space Grotesk",sans-serif;font-weight:600;font-size:13px;border:none;background:transparent;color:var(--slate-2);padding:6px 12px;border-radius:999px;cursor:pointer;transition:.2s;letter-spacing:.02em}
.tsx-landing .lang-toggle button.active{background:#fff;color:var(--carbon);box-shadow:var(--shadow-sm)}
.tsx-landing .login-link{display:inline-flex;align-items:center;gap:7px;font-weight:600;font-size:15px;color:var(--carbon);padding:9px 12px;white-space:nowrap;cursor:pointer}
.tsx-landing .login-link:hover{color:var(--teal-700)}
.tsx-landing .login-link svg{width:17px;height:17px}
.tsx-landing .hero{padding:74px 0 64px;overflow:hidden;background:radial-gradient(1100px 520px at 78% -8%,var(--teal-50),transparent 60%),radial-gradient(800px 400px at 6% 8%,#F2FBFC,transparent 55%)}
.tsx-landing .hero-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:54px;align-items:center}
.tsx-landing .hero h1{font-size:clamp(38px,5vw,62px);letter-spacing:-.03em}
.tsx-landing .hero h1 .hl{color:var(--teal-700);position:relative;white-space:nowrap}
.tsx-landing .hero-sub{font-size:19px;color:var(--slate);margin-top:22px;max-width:34ch}
.tsx-landing .hero-cta{display:flex;gap:14px;margin-top:34px;flex-wrap:wrap}
.tsx-landing .hero-meta{display:flex;gap:26px;margin-top:30px;flex-wrap:wrap}
.tsx-landing .hero-meta div{display:flex;flex-direction:column}
.tsx-landing .hero-meta b{font-family:"Space Grotesk",sans-serif;font-size:24px;color:var(--carbon)}
.tsx-landing .hero-meta span{font-size:13.5px;color:var(--slate-2)}
.tsx-landing .chip-int{display:inline-flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:7px 14px 7px 8px;font-size:13.5px;font-weight:600;color:var(--slate);box-shadow:var(--shadow-sm);margin-bottom:24px}
.tsx-landing .chip-int .dot{width:22px;height:22px;border-radius:7px;background:var(--ink);color:var(--teal);display:grid;place-items:center;font-family:"Space Grotesk";font-weight:700;font-size:12px}
.tsx-landing .hero-visual{position:relative}
.tsx-landing .browser{background:#fff;border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden;box-shadow:var(--shadow-lg)}
.tsx-landing .browser-bar{display:flex;align-items:center;gap:7px;padding:13px 16px;border-bottom:1px solid var(--line);background:var(--bg-2)}
.tsx-landing .browser-bar i{width:11px;height:11px;border-radius:50%;background:#D8E0E3;display:block}
.tsx-landing .browser-bar .url{margin-left:10px;flex:1;background:#fff;border:1px solid var(--line);border-radius:8px;font-size:12px;color:var(--slate-2);padding:6px 12px;font-family:"Space Grotesk"}
.tsx-landing .ph{position:relative;background:repeating-linear-gradient(135deg,#EEF4F5 0 14px,#F6FAFB 14px 28px);display:grid;place-items:center;color:var(--slate-2)}
.tsx-landing .ph::after{content:attr(data-label);position:absolute;bottom:12px;left:12px;font-family:"Space Grotesk",monospace;font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--slate-2);background:rgba(255,255,255,.85);border:1px solid var(--line);padding:4px 9px;border-radius:7px}
.tsx-landing .float-card{position:absolute;background:#fff;border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow-lg);padding:14px 16px;display:flex;align-items:center;gap:12px}
.tsx-landing .float-card .ic{width:40px;height:40px;border-radius:11px;display:grid;place-items:center;flex-shrink:0}
.tsx-landing .float-card .ic svg{width:21px;height:21px}
.tsx-landing .float-card b{font-family:"Space Grotesk";font-size:15px;display:block;line-height:1.2}
.tsx-landing .float-card span{font-size:12.5px;color:var(--slate-2)}
.tsx-landing .fc-1{left:-26px;top:54px;animation:tsx-floaty 6s ease-in-out infinite}
.tsx-landing .fc-2{right:-22px;bottom:48px;animation:tsx-floaty 7s ease-in-out .8s infinite}
@keyframes tsx-floaty{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
.tsx-landing .trust{padding:30px 0 8px}
.tsx-landing .trust p{text-align:center;font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--slate-2);font-weight:600;font-family:"Space Grotesk"}
.tsx-landing .trust-row{display:flex;justify-content:center;align-items:center;gap:46px;flex-wrap:wrap;margin-top:20px;opacity:.7}
.tsx-landing .trust-row span{font-family:"Space Grotesk";font-weight:700;font-size:20px;color:var(--slate-2);letter-spacing:-.01em}
.tsx-landing .sec{padding:96px 0}
.tsx-landing .sec-head{max-width:680px;margin:0 auto 56px;text-align:center}
.tsx-landing .sec-head h2{font-size:clamp(30px,3.6vw,44px);margin-top:16px}
.tsx-landing .sec-head p{margin-top:18px;font-size:18px;color:var(--slate)}
.tsx-landing .sec-head .eyebrow{justify-content:center}
.tsx-landing .bg-soft{background:var(--bg-2)}
.tsx-landing .modules{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.tsx-landing .mod{background:#fff;border:1px solid var(--line);border-radius:var(--r-lg);padding:32px;display:flex;flex-direction:column;transition:transform .35s var(--ease),box-shadow .35s var(--ease),border-color .35s;position:relative;overflow:hidden}
.tsx-landing .mod:hover{transform:translateY(-6px);box-shadow:var(--shadow-lg);border-color:var(--teal-100)}
.tsx-landing .mod-ic{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;margin-bottom:22px}
.tsx-landing .mod-ic svg{width:27px;height:27px}
.tsx-landing .mod h3{font-size:23px;margin-bottom:10px}
.tsx-landing .mod .num{position:absolute;top:24px;right:28px;font-family:"Space Grotesk";font-weight:700;font-size:15px;color:var(--line-2)}
.tsx-landing .mod p{font-size:15.5px;color:var(--slate);margin-bottom:20px}
.tsx-landing .mod ul{display:flex;flex-direction:column;gap:11px;margin-top:auto}
.tsx-landing .mod li{display:flex;gap:10px;font-size:14.5px;color:var(--carbon);align-items:flex-start}
.tsx-landing .mod li svg{width:18px;height:18px;color:var(--teal);flex-shrink:0;margin-top:2px}
.tsx-landing .mod-ic.t-help{background:var(--teal-50);color:var(--teal-700)}
.tsx-landing .mod-ic.t-ops{background:#EAF0FF;color:#3858C9}
.tsx-landing .mod-ic.t-fin{background:#E9F8EF;color:#1E9E5A}
.tsx-landing .split{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center}
.tsx-landing .split h2{font-size:clamp(28px,3vw,38px);margin:16px 0 18px}
.tsx-landing .split-list{display:flex;flex-direction:column;gap:18px;margin-top:26px}
.tsx-landing .split-list li{display:flex;gap:14px;align-items:flex-start}
.tsx-landing .split-list .si{width:38px;height:38px;border-radius:11px;background:var(--teal-50);color:var(--teal-700);display:grid;place-items:center;flex-shrink:0}
.tsx-landing .split-list .si svg{width:19px;height:19px}
.tsx-landing .split-list b{font-family:"Space Grotesk";font-size:16.5px;display:block;margin-bottom:2px}
.tsx-landing .split-list p{font-size:14.5px;color:var(--slate)}
.tsx-landing .steps{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;counter-reset:s}
.tsx-landing .step{position:relative;padding-top:30px}
.tsx-landing .step::before{counter-increment:s;content:counter(s,decimal-leading-zero);font-family:"Space Grotesk";font-weight:700;font-size:15px;color:var(--teal-700);background:var(--teal-50);border:1px solid var(--teal-100);width:46px;height:46px;border-radius:13px;display:grid;place-items:center;margin-bottom:20px}
.tsx-landing .step h3{font-size:19px;margin-bottom:9px}
.tsx-landing .step p{font-size:14.5px;color:var(--slate)}
.tsx-landing .step:not(:last-child)::after{content:"";position:absolute;top:53px;left:60px;right:-11px;height:2px;background:linear-gradient(90deg,var(--line-2),transparent)}
.tsx-landing .benefits{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.tsx-landing .ben{background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:26px;transition:.3s}
.tsx-landing .ben:hover{border-color:var(--teal-100);box-shadow:var(--shadow)}
.tsx-landing .ben .bi{width:44px;height:44px;border-radius:12px;background:var(--bg-3);color:var(--teal-700);display:grid;place-items:center;margin-bottom:16px}
.tsx-landing .ben .bi svg{width:22px;height:22px}
.tsx-landing .ben h3{font-size:18px;margin-bottom:8px}
.tsx-landing .ben p{font-size:14.5px;color:var(--slate)}
.tsx-landing .cta-band{background:linear-gradient(135deg,var(--ink) 0%,#13303A 60%,#0E4A52 120%);border-radius:var(--r-xl);padding:64px;text-align:center;color:#fff;position:relative;overflow:hidden}
.tsx-landing .cta-band::before{content:"";position:absolute;inset:0;background:radial-gradient(600px 300px at 80% 0%,rgba(17,188,201,.32),transparent 60%)}
.tsx-landing .cta-band>*{position:relative}
.tsx-landing .cta-band h2{color:#fff;font-size:clamp(28px,3.4vw,42px)}
.tsx-landing .cta-band p{color:#B8C7CF;font-size:18px;margin:18px auto 32px;max-width:52ch}
.tsx-landing .cta-band .hero-cta{justify-content:center}
.tsx-landing .faq{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.tsx-landing .faq-item{background:#fff;border:1px solid var(--line);border-radius:var(--r);overflow:hidden;transition:border-color .3s,box-shadow .3s}
.tsx-landing .faq-item[open]{border-color:var(--teal-100);box-shadow:var(--shadow)}
.tsx-landing .faq-item summary{display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;padding:22px 26px;font-family:"Space Grotesk";font-weight:600;font-size:18px;list-style:none}
.tsx-landing .faq-item summary::-webkit-details-marker{display:none}
.tsx-landing .faq-item summary .ico{width:30px;height:30px;border-radius:9px;background:var(--bg-2);color:var(--teal-700);display:grid;place-items:center;flex-shrink:0;transition:.3s}
.tsx-landing .faq-item[open] summary .ico{background:var(--teal);color:#fff;transform:rotate(45deg)}
.tsx-landing .faq-item .ans{padding:0 26px 24px;color:var(--slate);font-size:15.5px;max-width:64ch}
.tsx-landing .contact-grid{display:grid;grid-template-columns:1fr 1.05fr;gap:54px;align-items:start}
.tsx-landing .login-aside h2{font-size:clamp(28px,3vw,40px);margin:16px 0 18px}
.tsx-landing .login-aside>p{font-size:17px;color:var(--slate);max-width:38ch}
.tsx-landing .login-card{background:#fff;border:1px solid var(--line);border-radius:var(--r-lg);padding:40px;box-shadow:var(--shadow)}
.tsx-landing .login-card .login-header{text-align:center;margin-bottom:28px}
.tsx-landing .login-header .login-ico{width:52px;height:52px;border-radius:14px;background:var(--teal-50);color:var(--teal-700);display:grid;place-items:center;margin:0 auto 14px}
.tsx-landing .login-header .login-ico svg{width:26px;height:26px}
.tsx-landing .login-header h3{font-size:22px}
.tsx-landing .login-fields{display:flex;flex-direction:column;gap:16px}
.tsx-landing .login-field label{display:block;font-size:13.5px;font-weight:600;color:var(--carbon);margin-bottom:7px;font-family:"Space Grotesk"}
.tsx-landing .login-field .input-wrap{position:relative}
.tsx-landing .login-field .input-wrap .prepend{position:absolute;left:14px;top:50%;transform:translateY(-50%);width:17px;height:17px;color:var(--slate-2);pointer-events:none}
.tsx-landing .login-field .input-wrap .prepend svg{width:17px;height:17px}
.tsx-landing .login-field input{width:100%;font-family:inherit;font-size:15.5px;color:var(--carbon);padding:13px 15px 13px 40px;border:1px solid var(--line-2);border-radius:var(--r-sm);background:var(--bg);transition:border-color .2s,box-shadow .2s;outline:none}
.tsx-landing .login-field input::placeholder{color:var(--slate-2)}
.tsx-landing .login-field input:focus{border-color:var(--teal);box-shadow:0 0 0 4px var(--teal-50)}
.tsx-landing .login-error{padding:12px 16px;background:#FEF2F2;border:1px solid #FECACA;border-radius:var(--r-sm);color:#DC2626;font-size:14px;text-align:center;margin-bottom:20px}
.tsx-landing .login-success{padding:12px 16px;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:var(--r-sm);color:#16A34A;font-size:14px;text-align:center;margin-bottom:20px}
.tsx-landing .login-card .btn-block{margin-top:6px}
.tsx-landing .login-card .btn-text{display:inline-flex;align-items:center;gap:6px;background:none;border:none;color:var(--teal-700);font-family:"Space Grotesk",sans-serif;font-weight:600;font-size:14.5px;cursor:pointer;padding:10px 0;transition:color .2s;width:100%;justify-content:center}
.tsx-landing .login-card .btn-text:hover{color:var(--teal)}
.tsx-landing .footer{background:var(--ink);color:#A7B6BE;padding:70px 0 30px}
.tsx-landing .footer-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:40px;padding-bottom:46px;border-bottom:1px solid rgba(255,255,255,.08)}
.tsx-landing .footer img{height:34px;margin-bottom:18px;filter:brightness(0) invert(1)}
.tsx-landing .footer-grid>div>p{font-size:14.5px;max-width:30ch;color:#90A1AA}
.tsx-landing .footer h4{color:#fff;font-size:14px;letter-spacing:.04em;margin-bottom:16px;font-family:"Space Grotesk"}
.tsx-landing .footer-grid ul{display:flex;flex-direction:column;gap:10px}
.tsx-landing .footer-grid a{font-size:14.5px;color:#A7B6BE;transition:color .2s}
.tsx-landing .footer-grid a:hover{color:var(--teal)}
.tsx-landing .footer-bottom{display:flex;justify-content:space-between;align-items:center;gap:18px;padding-top:24px;flex-wrap:wrap}
.tsx-landing .footer-bottom p{font-size:13.5px;color:#7E8F98}
.tsx-landing .footer-soc{display:flex;gap:10px}
.tsx-landing .footer-soc a{width:38px;height:38px;border-radius:11px;border:1px solid rgba(255,255,255,.12);display:grid;place-items:center;color:#A7B6BE;transition:.25s}
.tsx-landing .footer-soc a:hover{background:var(--teal);color:#04282B;border-color:var(--teal)}
.tsx-landing .footer-soc svg{width:18px;height:18px}
.tsx-landing .wa-float{position:fixed;right:24px;bottom:24px;z-index:80;display:flex;align-items:center;gap:0;background:#25D366;color:#063620;border-radius:999px;padding:15px;box-shadow:0 14px 34px -10px rgba(37,211,102,.6);transition:gap .35s var(--ease),padding .35s var(--ease),transform .25s;overflow:hidden;font-family:"Space Grotesk";font-weight:600}
.tsx-landing .wa-float svg{width:28px;height:28px;flex-shrink:0}
.tsx-landing .wa-float span{max-width:0;opacity:0;white-space:nowrap;transition:max-width .35s var(--ease),opacity .3s}
.tsx-landing .wa-float:hover{gap:10px;padding:15px 22px 15px 15px}
.tsx-landing .wa-float:hover span{max-width:160px;opacity:1}
.tsx-landing .reveal{opacity:1;transform:none}
[data-lang="en"] .es{display:none}
[data-lang="es"] .en{display:none}
@media(max-width:1000px){
  .tsx-landing .hero-grid{grid-template-columns:1fr;gap:48px}
  .tsx-landing .hero-sub{max-width:46ch}
  .tsx-landing .split{grid-template-columns:1fr;gap:40px}
  .tsx-landing .modules{grid-template-columns:1fr}
  .tsx-landing .steps{grid-template-columns:1fr 1fr}
  .tsx-landing .step:not(:last-child)::after{display:none}
  .tsx-landing .benefits{grid-template-columns:1fr 1fr}
  .tsx-landing .contact-grid{grid-template-columns:1fr;gap:40px}
  .tsx-landing .footer-grid{grid-template-columns:1fr 1fr;gap:34px}
  .tsx-landing .nav-links{display:none}
}
@media(max-width:620px){
  .tsx-landing{font-size:16px}
  .tsx-landing .wrap{padding:0 18px}
  .tsx-landing .sec{padding:64px 0}
  .tsx-landing .hero{padding:48px 0 40px}
  .tsx-landing .two{grid-template-columns:1fr}
  .tsx-landing .steps,.tsx-landing .benefits{grid-template-columns:1fr}
  .tsx-landing .cta-band{padding:40px 24px}
  .tsx-landing .footer-grid{grid-template-columns:1fr 1fr}
  .tsx-landing .float-card{display:none}
  .tsx-landing .hero-meta{gap:18px}
  .tsx-landing .login-link span{display:none}
  .tsx-landing .wa-float span{display:none}
}
  `],
  template: `
<div class="tsx-landing" [attr.data-lang]="currentLang">
  <header class="site-header" id="top" #siteHeader>
    <div class="wrap nav">
      <a href="#top" class="brand" aria-label="TSX inicio">
        <img src="assets/tsx-logo.png" alt="TSX Service Experience — Softlond">
      </a>
      <nav class="nav-links" aria-label="Principal">
        <a href="#modulos"><span class="es">Módulos</span><span class="en">Modules</span></a>
        <a href="#operativa"><span class="es">Plataforma</span><span class="en">Platform</span></a>
        <a href="#como"><span class="es">Cómo funciona</span><span class="en">How it works</span></a>
        <a href="#faq">FAQ</a>
        <a href="#login"><span class="es">Iniciar sesión</span><span class="en">Log in</span></a>
      </nav>
      <div class="nav-right">
        <div class="lang-toggle" role="group" attr.aria-label="{{ currentLang === 'es' ? 'Idioma' : 'Language' }}">
          <button [class.active]="currentLang==='es'" (click)="setLang('es')">ES</button>
          <button [class.active]="currentLang==='en'" (click)="setLang('en')">EN</button>
        </div>
        <a class="login-link" href="#login" (click)="scrollToLogin($event)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
          <span class="es">Iniciar sesión</span><span class="en">Log in</span>
        </a>
        <a class="btn btn-primary" href="#login" (click)="scrollToLogin($event)">
          <span class="es">Solicitar demo</span><span class="en">Request demo</span>
        </a>
      </div>
    </div>
  </header>

  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <span class="chip-int reveal"><span class="dot">T</span><span class="es">Integrado nativamente con Thurni</span><span class="en">Natively integrated with Thurni</span></span>
        <h1 class="reveal">
          <span class="es">Tu mesa de ayuda y tus proyectos, <span class="hl">en una sola plataforma</span>.</span>
          <span class="en">Your help desk and your projects, <span class="hl">on one platform</span>.</span>
        </h1>
        <p class="hero-sub reveal">
          <span class="es">TSX unifica la Mesa de Ayuda, la gestión Operativa y el control Financiero de tus proyectos. Más trazabilidad, menos hojas de cálculo.</span>
          <span class="en">TSX unifies your Help Desk, Operations management and Financial control of projects. More traceability, fewer spreadsheets.</span>
        </p>
        <div class="hero-cta reveal">
          <a class="btn btn-primary btn-lg" href="#login" (click)="scrollToLogin($event)">
            <span class="es">Solicitar una demo</span><span class="en">Request a demo</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </a>
          <a class="btn btn-ghost btn-lg" href="https://wa.me/573007393720" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.207zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
            <span class="es">Hablar por WhatsApp</span><span class="en">Chat on WhatsApp</span>
          </a>
        </div>
        <div class="hero-meta reveal">
          <div><b>3</b><span class="es">módulos integrados</span><span class="en">integrated modules</span></div>
          <div><b>1</b><span class="es">sola fuente de verdad</span><span class="en">single source of truth</span></div>
          <div><b>24/7</b><span class="es">trazabilidad de tu operación</span><span class="en">operation traceability</span></div>
        </div>
      </div>
      <div class="hero-visual reveal">
        <div class="browser">
          <div class="browser-bar"><i></i><i></i><i></i><div class="url">app.tsxsoftlond.com/dashboard</div></div>
          <div class="ph" style="aspect-ratio:4/3" data-label="DASHBOARD TSX · captura real"></div>
        </div>
        <div class="float-card fc-1">
          <div class="ic" style="background:var(--teal-50);color:var(--teal-700)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
          <div><b>SLA cumplido</b><span class="es">Ticket #2048 resuelto</span><span class="en">Ticket #2048 resolved</span></div>
        </div>
        <div class="float-card fc-2">
          <div class="ic" style="background:#E9F8EF;color:#1E9E5A"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
          <div><b>+18% <span class="es">margen</span><span class="en">margin</span></b><span class="es">Proyecto Andes</span><span class="en">Andes project</span></div>
        </div>
      </div>
    </div>
  </section>

  <section class="trust">
    <div class="wrap">
      <p><span class="es">La plataforma de servicio y proyectos de Softlond</span><span class="en">The service & projects platform by Softlond</span></p>
      <div class="trust-row">
        <span>softlond</span><span>thurni</span><span>service&nbsp;experience</span><span>B2B</span><span>Gov</span>
      </div>
    </div>
  </section>

  <section class="sec bg-soft" id="modulos">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow reveal"><span class="es">Tres módulos, una plataforma</span><span class="en">Three modules, one platform</span></span>
        <h2 class="reveal"><span class="es">Todo lo que tu operación necesita, conectado</span><span class="en">Everything your operation needs, connected</span></h2>
        <p class="reveal"><span class="es">La Mesa de Ayuda alimenta a la gestión Operativa, y la Operativa alimenta a la Financiera. Sin reprocesos ni datos sueltos.</span><span class="en">The Help Desk feeds Operations, and Operations feeds Finance. No rework, no scattered data.</span></p>
      </div>
      <div class="modules">
        <article class="mod reveal">
          <span class="num">01</span>
          <div class="mod-ic t-help"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
          <h3><span class="es">Mesa de Ayuda</span><span class="en">Help Desk</span></h3>
          <p><span class="es">Centraliza solicitudes, tickets y soporte con SLAs claros y atención multicanal.</span><span class="en">Centralize requests, tickets and support with clear SLAs and multichannel attention.</span></p>
          <ul>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Tickets con prioridades y SLA</span><span class="en">Tickets with priorities & SLA</span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Base de conocimiento y autoservicio</span><span class="en">Knowledge base & self-service</span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Métricas de satisfacción y tiempos</span><span class="en">Satisfaction & response metrics</span></li>
          </ul>
        </article>
        <article class="mod reveal">
          <span class="num">02</span>
          <div class="mod-ic t-ops"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></div>
          <h3><span class="es">Gestión Operativa</span><span class="en">Operations</span></h3>
          <p><span class="es">Planifica, asigna y ejecuta proyectos con tareas, responsables y avance en tiempo real.</span><span class="en">Plan, assign and execute projects with tasks, owners and real-time progress.</span></p>
          <ul>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Cronogramas y tableros de avance</span><span class="en">Timelines & progress boards</span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Asignación de equipos y recursos</span><span class="en">Team & resource allocation</span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Trazabilidad de cada actividad</span><span class="en">Full activity traceability</span></li>
          </ul>
        </article>
        <article class="mod reveal">
          <span class="num">03</span>
          <div class="mod-ic t-fin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
          <h3><span class="es">Gestión Financiera</span><span class="en">Finance</span></h3>
          <p><span class="es">Controla presupuestos, costos y rentabilidad de cada proyecto desde un mismo lugar.</span><span class="en">Control budgets, costs and profitability of every project from one place.</span></p>
          <ul>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Presupuesto vs. ejecución</span><span class="en">Budget vs. actuals</span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Costos, ingresos y márgenes</span><span class="en">Costs, revenue & margins</span></li>
            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span class="es">Reportes para dirección y auditoría</span><span class="en">Reports for management & audit</span></li>
          </ul>
        </article>
      </div>
    </div>
  </section>

  <section class="sec" id="operativa">
    <div class="wrap split">
      <div class="split-copy">
        <span class="eyebrow reveal"><span class="es">Una sola fuente de verdad</span><span class="en">A single source of truth</span></span>
        <h2 class="reveal"><span class="es">De la solicitud al resultado financiero, sin saltar de herramienta</span><span class="en">From request to financial result, without switching tools</span></h2>
        <p class="muted reveal" style="font-size:17px"><span class="es">Cada ticket, tarea y costo vive en el mismo flujo. Lo que entra por la Mesa de Ayuda se convierte en trabajo operativo y se refleja, automáticamente, en las finanzas del proyecto.</span><span class="en">Every ticket, task and cost lives in the same flow. What comes in through the Help Desk becomes operational work and is automatically reflected in the project's finances.</span></p>
        <ul class="split-list">
          <li class="reveal">
            <div class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg></div>
            <div><b><span class="es">Datos conectados de punta a punta</span><span class="en">Connected data end to end</span></b><p><span class="es">Sin re-digitar información entre áreas ni planillas paralelas.</span><span class="en">No re-keying data across teams or parallel spreadsheets.</span></p></div>
          </li>
          <li class="reveal">
            <div class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
            <div><b><span class="es">Decisiones en tiempo real</span><span class="en">Real-time decisions</span></b><p><span class="es">Tableros y alertas que muestran avance, riesgos y rentabilidad al instante.</span><span class="en">Dashboards and alerts showing progress, risk and profitability instantly.</span></p></div>
          </li>
          <li class="reveal">
            <div class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
            <div><b><span class="es">Control y cumplimiento</span><span class="en">Control & compliance</span></b><p><span class="es">Trazabilidad y reportes pensados para empresas y sector público.</span><span class="en">Traceability and reports built for enterprise and public sector.</span></p></div>
          </li>
        </ul>
      </div>
      <div class="split-media reveal">
        <div class="browser">
          <div class="browser-bar"><i></i><i></i><i></i><div class="url">app.tsxsoftlond.com/proyectos</div></div>
          <div class="ph" style="aspect-ratio:5/4" data-label="VISTA OPERATIVA · captura real"></div>
        </div>
      </div>
    </div>
  </section>

  <section class="sec bg-soft" id="como">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow reveal"><span class="es">Cómo funciona</span><span class="en">How it works</span></span>
        <h2 class="reveal"><span class="es">En marcha en cuatro pasos</span><span class="en">Up and running in four steps</span></h2>
      </div>
      <div class="steps">
        <div class="step reveal"><h3><span class="es">Conectamos</span><span class="en">We connect</span></h3><p><span class="es">Integramos TSX con Thurni y los sistemas que ya usas.</span><span class="en">We integrate TSX with Thurni and your existing systems.</span></p></div>
        <div class="step reveal"><h3><span class="es">Configuramos</span><span class="en">We configure</span></h3><p><span class="es">Definimos flujos de mesa de ayuda, proyectos y finanzas a tu medida.</span><span class="en">We set up help desk, project and finance flows to fit you.</span></p></div>
        <div class="step reveal"><h3><span class="es">Operas</span><span class="en">You operate</span></h3><p><span class="es">Tu equipo trabaja en una sola plataforma intuitiva.</span><span class="en">Your team works on one intuitive platform.</span></p></div>
        <div class="step reveal"><h3><span class="es">Decides</span><span class="en">You decide</span></h3><p><span class="es">Mides resultados y rentabilidad con datos confiables.</span><span class="en">You measure results and profitability with reliable data.</span></p></div>
      </div>
    </div>
  </section>

  <section class="sec">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow reveal"><span class="es">Por qué TSX</span><span class="en">Why TSX</span></span>
        <h2 class="reveal"><span class="es">Menos dispersión, más control</span><span class="en">Less scatter, more control</span></h2>
      </div>
      <div class="benefits">
        <div class="ben reveal"><div class="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg></div><h3><span class="es">Todo en un lugar</span><span class="en">All in one place</span></h3><p><span class="es">Soporte, proyectos y finanzas dejan de vivir en herramientas separadas.</span><span class="en">Support, projects and finance stop living in separate tools.</span></p></div>
        <div class="ben reveal"><div class="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg></div><h3><span class="es">Implementación ágil</span><span class="en">Fast implementation</span></h3><p><span class="es">Configuración guiada por el equipo de Softlond, sin proyectos eternos.</span><span class="en">Guided setup by the Softlond team, no endless rollouts.</span></p></div>
        <div class="ben reveal"><div class="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 6l-9.5 9.5-5-5L1 18"/><polyline points="17 6 23 6 23 12"/></svg></div><h3><span class="es">Visibilidad financiera</span><span class="en">Financial visibility</span></h3><p><span class="es">Sabes la rentabilidad real de cada proyecto, no al cierre, sino hoy.</span><span class="en">Know the real profitability of each project today, not at close.</span></p></div>
        <div class="ben reveal"><div class="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div><h3><span class="es">Pensado para equipos</span><span class="en">Built for teams</span></h3><p><span class="es">Roles, permisos y vistas para soporte, operación y dirección.</span><span class="en">Roles, permissions and views for support, ops and management.</span></p></div>
        <div class="ben reveal"><div class="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div><h3><span class="es">Seguro y auditable</span><span class="en">Secure & auditable</span></h3><p><span class="es">Trazabilidad y registros listos para auditoría y sector público.</span><span class="en">Traceability and logs ready for audit and public sector.</span></p></div>
        <div class="ben reveal"><div class="bi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-6 0v4"/><rect x="2" y="9" width="20" height="13" rx="2"/><path d="M12 13v4"/></svg></div><h3><span class="es">Integrado con Thurni</span><span class="en">Integrated with Thurni</span></h3><p><span class="es">Conecta TSX con tu ecosistema sin empezar de cero.</span><span class="en">Connect TSX with your ecosystem without starting over.</span></p></div>
      </div>
    </div>
  </section>

  <section class="sec" style="padding-top:0">
    <div class="wrap">
      <div class="cta-band reveal">
        <h2><span class="es">¿Listo para ver TSX en acción?</span><span class="en">Ready to see TSX in action?</span></h2>
        <p><span class="es">Agenda una demo personalizada y descubre cómo unificar tu mesa de ayuda y tus proyectos en una sola plataforma.</span><span class="en">Book a personalized demo and discover how to unify your help desk and projects on one platform.</span></p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="#login" (click)="scrollToLogin($event)"><span class="es">Solicitar una demo</span><span class="en">Request a demo</span></a>
          <a class="btn btn-wa btn-lg" href="https://wa.me/573007393720" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.207zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
            <span class="es">WhatsApp directo</span><span class="en">Direct WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  </section>

  <section class="sec bg-soft" id="faq">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow reveal"><span class="es">Preguntas frecuentes</span><span class="en">FAQ</span></span>
        <h2 class="reveal"><span class="es">Lo que necesitas saber sobre TSX</span><span class="en">What you need to know about TSX</span></h2>
      </div>
      <div class="faq">
        <details class="faq-item reveal">
          <summary><span><span class="es">¿Qué es TSX?</span><span class="en">What is TSX?</span></span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></summary>
          <div class="ans"><span class="es">TSX es la plataforma de Softlond que reúne la Mesa de Ayuda, la gestión Operativa y la gestión Financiera de proyectos en un solo lugar, integrada de forma nativa con Thurni.</span><span class="en">TSX is Softlond's platform that brings together Help Desk, Operations and Financial project management in one place, natively integrated with Thurni.</span></div>
        </details>
        <details class="faq-item reveal">
          <summary><span><span class="es">¿Qué módulos incluye?</span><span class="en">Which modules are included?</span></span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></summary>
          <div class="ans"><span class="es">Tres módulos conectados: Mesa de Ayuda (atención y tickets), Gestión Operativa (planeación y ejecución de proyectos) y Gestión Financiera (presupuestos, costos y rentabilidad).</span><span class="en">Three connected modules: Help Desk (support & tickets), Operations (project planning & execution) and Finance (budgets, costs & profitability).</span></div>
        </details>
        <details class="faq-item reveal">
          <summary><span><span class="es">¿Se integra con otras herramientas?</span><span class="en">Does it integrate with other tools?</span></span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></summary>
          <div class="ans"><span class="es">Sí. TSX está integrado de forma nativa con Thurni y se conecta con los sistemas que ya usa tu organización.</span><span class="en">Yes. TSX is natively integrated with Thurni and connects with the systems your organization already uses.</span></div>
        </details>
        <details class="faq-item reveal">
          <summary><span><span class="es">¿Para qué tipo de empresas es?</span><span class="en">Who is it for?</span></span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></summary>
          <div class="ans"><span class="es">Para empresas medianas y grandes, equipos de proyectos y finanzas, y entidades del sector público que necesitan trazabilidad y control de su operación.</span><span class="en">For mid-size and large companies, project and finance teams, and public-sector entities that need traceability and control over their operation.</span></div>
        </details>
        <details class="faq-item reveal">
          <summary><span><span class="es">¿Cómo solicito una demo?</span><span class="en">How do I request a demo?</span></span><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></summary>
          <div class="ans"><span class="es">Completa el formulario en la sección de acceso o escríbenos por WhatsApp al +57 300 739 3720. Un asesor de Softlond te contactará.</span><span class="en">Fill out the form in the access section or message us on WhatsApp at +57 300 739 3720. A Softlond advisor will reach out.</span></div>
        </details>
      </div>
    </div>
  </section>

  <section class="sec" id="login">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow reveal"><span class="es">Acceso</span><span class="en">Access</span></span>
        <h2 class="reveal"><span class="es">Accede a tu plataforma</span><span class="en">Access your platform</span></h2>
        <p class="reveal">
          <span class="es">Ingresa con las credenciales que tu empresa te ha asignado</span>
          <span class="en">Enter with the credentials assigned by your company</span>
        </p>
      </div>
      <div class="contact-grid reveal">
        <div class="login-aside">
          <h2><span class="es">¿No tienes cuenta?</span><span class="en">Don't have an account?</span></h2>
          <p><span class="es">TSX está disponible para empresas medianas y grandes, equipos de proyectos y entidades del sector público. Solicita una demo y descubre cómo podemos ayudarte.</span><span class="en">TSX is available for mid-size and large companies, project teams, and public-sector entities. Request a demo and discover how we can help.</span></p>
          <div style="margin-top:28px">
            <a class="btn btn-primary" href="https://wa.me/573007393720" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" fill="currentColor" style="width:18px;height:18px"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24z"/></svg>
              <span class="es">Hablar con ventas</span><span class="en">Talk to sales</span>
            </a>
          </div>
        </div>
        <div class="login-card">
          @if (error()) {
            <div class="login-error">{{ error() }}</div>
          }
          @if (forgotSuccess()) {
            <div class="login-success">{{ forgotSuccess() }}</div>
          }
          @if (!showForgotPassword()) {
            <div class="login-header">
              <div class="login-ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </div>
              <h3><span class="es">Iniciar sesión</span><span class="en">Sign in</span></h3>
            </div>
            <div class="login-fields">
              <div class="login-field">
                <label><span class="es">Empresa</span><span class="en">Company</span></label>
                <div class="input-wrap">
                  <span class="prepend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></span>
                  <input [(ngModel)]="credentials.tenantAlias" [placeholder]="currentLang === 'es' ? 'mi-empresa' : 'my-company'" name="tenant" (keydown.enter)="doLogin()">
                </div>
              </div>
              <div class="login-field">
                <label><span class="es">Usuario</span><span class="en">Username</span></label>
                <div class="input-wrap">
                  <span class="prepend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
                  <input [(ngModel)]="credentials.username" [placeholder]="currentLang === 'es' ? 'usuario' : 'username'" name="username" (keydown.enter)="doLogin()">
                </div>
              </div>
              <div class="login-field">
                <label><span class="es">Contraseña</span><span class="en">Password</span></label>
                <div class="input-wrap">
                  <span class="prepend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
                  <input [(ngModel)]="credentials.password" type="password" [placeholder]="currentLang === 'es' ? '••••••••' : '••••••••'" name="password" (keydown.enter)="doLogin()">
                </div>
              </div>
              <button (click)="doLogin()" [disabled]="loading()" class="btn btn-primary btn-lg btn-block">
                {{ loading() ? (currentLang === 'es' ? 'Ingresando...' : 'Signing in...') : (currentLang === 'es' ? 'Ingresar' : 'Sign in') }}
              </button>
              <button (click)="showForgotPassword.set(true)" type="button" class="btn-text">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span class="es">¿Olvidaste tu contraseña?</span><span class="en">Forgot your password?</span>
              </button>
            </div>
          } @else {
            <div class="login-header">
              <div class="login-ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              </div>
              <h3><span class="es">Recuperar contraseña</span><span class="en">Recover password</span></h3>
            </div>
            <div class="login-fields">
              <div class="login-field">
                <label><span class="es">Empresa</span><span class="en">Company</span></label>
                <div class="input-wrap">
                  <span class="prepend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></span>
                  <input [(ngModel)]="forgotTenantAlias" [placeholder]="currentLang === 'es' ? 'mi-empresa' : 'my-company'" name="ft" (keydown.enter)="doForgotPassword()">
                </div>
              </div>
              <div class="login-field">
                <label><span class="es">Correo electrónico</span><span class="en">Email</span></label>
                <div class="input-wrap">
                  <span class="prepend"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>
                  <input [(ngModel)]="forgotEmail" type="email" [placeholder]="currentLang === 'es' ? 'usuario@ejemplo.com' : 'user@example.com'" name="fe" (keydown.enter)="doForgotPassword()">
                </div>
              </div>
              <button (click)="doForgotPassword()" [disabled]="forgotLoading()" class="btn btn-primary btn-lg btn-block">
                {{ forgotLoading() ? (currentLang === 'es' ? 'Enviando...' : 'Sending...') : (currentLang === 'es' ? 'Enviar enlace' : 'Send link') }}
              </button>
              <button (click)="backToLogin()" type="button" class="btn-text">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px"><polyline points="15 18 9 12 15 6"/></svg>
                <span class="es">Volver al inicio de sesión</span><span class="en">Back to sign in</span>
              </button>
            </div>
          }
          <p style="text-align:center;font-size:12.5px;color:var(--slate-2);margin-top:20px">
            <span class="es">Solo administradores y usuarios autorizados</span>
            <span class="en">Authorized administrators and users only</span>
          </p>
        </div>
      </div>
    </div>
  </section>

  <footer class="footer">
    <div class="wrap">
      <div class="footer-grid">
        <div>
          <img src="assets/tsx-logo-white.png" alt="TSX Service Experience — Softlond">
          <p><span class="es">La plataforma de Softlond para unificar mesa de ayuda, operación y finanzas de tus proyectos.</span><span class="en">Softlond's platform to unify help desk, operations and finance across your projects.</span></p>
        </div>
        <div>
          <h4><span class="es">Producto</span><span class="en">Product</span></h4>
          <ul>
            <li><a href="#modulos"><span class="es">Mesa de Ayuda</span><span class="en">Help Desk</span></a></li>
            <li><a href="#modulos"><span class="es">Gestión Operativa</span><span class="en">Operations</span></a></li>
            <li><a href="#modulos"><span class="es">Gestión Financiera</span><span class="en">Finance</span></a></li>
            <li><a href="#como"><span class="es">Cómo funciona</span><span class="en">How it works</span></a></li>
          </ul>
        </div>
        <div>
          <h4><span class="es">Empresa</span><span class="en">Company</span></h4>
          <ul>
            <li><a href="#operativa">Softlond</a></li>
            <li><a href="#faq">FAQ</a></li>
            <li><a href="#login"><span class="es">Iniciar sesión</span><span class="en">Log in</span></a></li>
          </ul>
        </div>
        <div>
          <h4><span class="es">Contacto</span><span class="en">Contact</span></h4>
          <ul>
            <li><a href="https://wa.me/573007393720" target="_blank" rel="noopener">WhatsApp +57 300 739 3720</a></li>
            <li><a href="mailto:comercial@softlond.co">comercial&#64;softlond.co</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© {{ currentYear }} Softlond · TSX Service Experience. <span class="es">Todos los derechos reservados.</span><span class="en">All rights reserved.</span></p>
        <div class="footer-soc">
          <a href="https://wa.me/573007393720" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.207zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg></a>
          <a href="mailto:comercial@softlond.co" aria-label="Email"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/></svg></a>
        </div>
      </div>
    </div>
  </footer>

  <a class="wa-float" href="https://wa.me/573007393720" target="_blank" rel="noopener" aria-label="WhatsApp">
    <svg viewBox="0 0 24 24" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.207zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
    <span class="es">Escríbenos</span><span class="en">Chat with us</span>
  </a>
</div>
  `
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  currentLang = 'es';
  currentYear = new Date().getFullYear();

  credentials: LoginRequest = { username: '', password: '', tenantAlias: '' };
  loading = signal(false);
  error = signal('');

  showForgotPassword = signal(false);
  forgotTenantAlias = signal('');
  forgotEmail = signal('');
  forgotLoading = signal(false);
  forgotSuccess = signal('');

  private revealTicking = false;

  ngOnInit(): void {
    if (this.isBrowser) {
      const saved = localStorage.getItem('tsx_lang');
      if (saved) { this.currentLang = saved; }
      this.applyLang();
      setTimeout(() => this.revealInView(), 100);
      setTimeout(() => this.tagRevealFallback(), 500);
    }
  }

  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.isBrowser) return;
    const header = document.querySelector('.tsx-landing .site-header');
    if (header) {
      header.classList.toggle('scrolled', window.scrollY > 8);
    }
    if (!this.revealTicking) {
      this.revealTicking = true;
      requestAnimationFrame(() => {
        this.revealInView();
        this.revealTicking = false;
      });
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isBrowser) return;
    if (!this.revealTicking) {
      this.revealTicking = true;
      requestAnimationFrame(() => {
        this.revealInView();
        this.revealTicking = false;
      });
    }
  }

  setLang(l: string): void {
    this.currentLang = l;
    if (this.isBrowser) {
      localStorage.setItem('tsx_lang', l);
    }
    this.applyLang();
  }

  private applyLang(): void {
    const html = document.documentElement;
    html.setAttribute('lang', this.currentLang);
    html.setAttribute('data-lang', this.currentLang);
    document.querySelectorAll('.tsx-landing [data-setlang]').forEach(b => {
      b.classList.toggle('active', (b as HTMLElement).dataset['setlang'] === this.currentLang);
    });
  }

  scrollToLogin(e: Event): void {
    e.preventDefault();
    if (!this.isBrowser) return;
    const el = document.getElementById('login');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private revealInView(): void {
    if (!this.isBrowser) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.tsx-landing .reveal:not(.in)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh - 60 && r.bottom > 0) {
        el.classList.add('in');
      }
    });
  }

  private tagRevealFallback(): void {
    if (!this.isBrowser) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.tsx-landing .reveal:not(.in)').forEach(el => {
      if (el.getBoundingClientRect().top < vh) {
        el.classList.add('in');
      }
    });
  }

  doLogin(): void {
    this.loading.set(true);
    this.error.set('');
    this.forgotSuccess.set('');
    this.auth.login(this.credentials).subscribe({
      next: () => {
        this.loading.set(false);
        if (this.auth.isSuperAdmin()) {
          this.router.navigate(['/admin']);
        } else if (this.auth.isAdmin()) {
          this.router.navigate(['/admin/inbox']);
        } else if (this.auth.isAgent()) {
          this.router.navigate(['/admin/my-tickets']);
        } else if (this.auth.isUser()) {
          this.router.navigate(['/mis-tickets']);
        } else {
          this.router.navigate(['/admin/inbox']);
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set(
          this.currentLang === 'es'
            ? 'Credenciales inválidas o empresa no encontrada'
            : 'Invalid credentials or company not found'
        );
      }
    });
  }

  doForgotPassword(): void {
    if (!this.forgotTenantAlias() || !this.forgotEmail()) {
      this.error.set(
        this.currentLang === 'es'
          ? 'Completa todos los campos'
          : 'Please fill in all fields'
      );
      return;
    }
    this.forgotLoading.set(true);
    this.error.set('');
    this.forgotSuccess.set('');
    this.auth.forgotPassword(this.forgotTenantAlias(), this.forgotEmail()).subscribe({
      next: resp => {
        this.forgotLoading.set(false);
        this.forgotSuccess.set(resp.message);
      },
      error: () => {
        this.forgotLoading.set(false);
        this.forgotSuccess.set(
          this.currentLang === 'es'
            ? 'Si el correo existe, recibirás un enlace de recuperación'
            : 'If the email exists, you will receive a recovery link'
        );
      }
    });
  }

  backToLogin(): void {
    this.showForgotPassword.set(false);
    this.forgotSuccess.set('');
    this.error.set('');
  }
}
