import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import './style.css';

const cards = [
  {ja: '彼女', en: 'She', role: 'だれが', color: 'peach', from: 0, lift: 273},
  {ja: 'プレーする', en: 'plays', role: 'どうする', color: 'lavender', from: 2, lift: 321},
  {ja: 'サッカー', en: 'soccer.', role: 'なにを', color: 'mint', from: 1, lift: 369},
];

function ease(frame, start, end) {
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
}

function Art({frame}) {
  return (
    <div className="art" style={{transform: 'rotate(-1deg)'}}>
      <Img
        src={staticFile('soccer.webp')}
        style={{transform: `scale(${1 + ease(frame, 0, 180) * 0.035})`}}
      />
    </div>
  );
}

function Cards({frame}) {
  const reveal = ease(frame, 457, 480);
  const enter = ease(frame, 88, 109);
  return (
    <div className="activity">
      {cards.map((card, index) => (
        <div className="target" key={card.role} style={{left: index * 283, opacity: enter}}>
          <span>{card.role}</span>
        </div>
      ))}
      {cards.map((card, index) => {
        const appear = ease(frame, 88 + card.from * 5, 111 + card.from * 5);
        const move = ease(frame, card.lift, card.lift + 27);
        const left = interpolate(move, [0, 1], [card.from * 283, index * 283]);
        const top = interpolate(move, [0, 1], [205, 64]);
        return (
          <div
            key={card.ja}
            className={`word ${card.color}`}
            style={{
              left,
              top: top + (1 - appear) * 30 - Math.sin(move * Math.PI) * 45,
              opacity: appear,
              zIndex: move > 0 && move < 1 ? 2 : 1,
            }}
          >
            <span className="ja" style={{transform: `translateY(${-reveal * 14}px)`}}>{card.ja}</span>
            <span className="en" style={{opacity: reveal, transform: `translateY(${(1 - reveal) * 9}px)`}}>{card.en}</span>
          </div>
        );
      })}
      {frame >= 402 && frame < 450 && (
        <div className="check" style={{opacity: ease(frame, 402, 413)}}>
          チェックする
          <span>✓</span>
        </div>
      )}
      {frame >= 450 && (
        <div className="answer" style={{opacity: reveal, transform: `translateY(${(1 - reveal) * 18}px)`}}>
          <div className="correct"><span>✓</span> 正解！</div>
          <div className="sentence">She <em>plays</em> soccer.</div>
        </div>
      )}
    </div>
  );
}

function Quiz({frame}) {
  const isHook = frame < 88;
  const isAnswer = frame >= 450;
  const headingStart = isHook ? 0 : isAnswer ? 450 : 88;
  const intro = ease(frame, headingStart, headingStart + 15);
  return (
    <>
      <header className="quiz-header" style={{transform: `translateY(${(1 - intro) * 13}px)`}}>
        <div className="eyebrow">{isAnswer ? '日本語カードから英文へ' : '英語の語順クイズ'}</div>
        <h1>{isHook ? <>日本語カードで<br />英文をつくれる？</> : isAnswer ? <>英語の順に並べると…</> : <>英語で話す順に<br />並べてみよう</>}</h1>
      </header>
      <Art frame={frame} />
      {isHook ? (
        <div className="prompt" style={{opacity: ease(frame, 14, 32)}}>彼女はサッカーをします。</div>
      ) : <Cards frame={frame} />}
    </>
  );
}

function EndCard({frame}) {
  const content = ease(frame, 630, 648);
  return (
    <AbsoluteFill className="end" style={{opacity: ease(frame, 626, 638)}}>
      <div className="end-cards" aria-hidden="true">
        {cards.map((card, index) => (
          <div key={card.ja} className={card.color}
            style={{transform: `translateY(${(1 - ease(frame, 630 + index * 3, 654 + index * 3)) * 45}px) rotate(${(index - 1) * 8}deg)`}}>
            {card.ja}
          </div>
        ))}
      </div>
      <div className="end-content" style={{opacity: content, transform: `translateY(${(1 - content) * 25}px)`}}>
        <div className="eyebrow">絵と日本語から、英文へ</div>
        <div className="brand">ことばの<br />ならべかた</div>
        <div className="end-cta">絵を見て、1問やってみよう</div>
        <div className="link-note">教材へのリンクは投稿本文へ</div>
      </div>
    </AbsoluteFill>
  );
}

export function SoccerShort() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill className="short">
      <Quiz frame={frame} />
      {frame >= 626 && <EndCard frame={frame} />}
      <Audio src={staticFile('cues.wav')} />
      <Sequence from={491}>
        <Audio src={staticFile('she-plays-soccer.wav')} volume={0.9} />
      </Sequence>
    </AbsoluteFill>
  );
}
