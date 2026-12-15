// SPDX-License-Identifier: MIT
#include "openfalcon_game.h"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <ctime>
#include <vector>

namespace {

inline int64_t nowMonotonicNs() {
    struct timespec ts{};
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return static_cast<int64_t>(ts.tv_sec) * 1000000000LL + ts.tv_nsec;
}

inline uint32_t argb(uint8_t a, uint8_t r, uint8_t g, uint8_t b) {
    return (static_cast<uint32_t>(a) << 24) |
           (static_cast<uint32_t>(r) << 16) |
           (static_cast<uint32_t>(g) << 8) |
           static_cast<uint32_t>(b);
}

void fillRect(uint32_t *fb, int w, int h, int rx, int ry, int rw, int rh, uint32_t col) {
    int x0 = std::max(0, rx);
    int y0 = std::max(0, ry);
    int x1 = std::min(w, rx + rw);
    int y1 = std::min(h, ry + rh);
    for (int y = y0; y < y1; ++y) {
        uint32_t *row = fb + y * w;
        for (int x = x0; x < x1; ++x) {
            row[x] = col;
        }
    }
}

void fillCircle(uint32_t *fb, int w, int h, float cx, float cy, float rad, uint32_t col) {
    int r = static_cast<int>(std::ceil(rad));
    int x0 = std::max(0, static_cast<int>(cx) - r);
    int y0 = std::max(0, static_cast<int>(cy) - r);
    int x1 = std::min(w - 1, static_cast<int>(cx) + r);
    int y1 = std::min(h - 1, static_cast<int>(cy) + r);
    float r2 = rad * rad;
    for (int y = y0; y <= y1; ++y) {
        float dy = (y + 0.5f) - cy;
        uint32_t *row = fb + y * w;
        for (int x = x0; x <= x1; ++x) {
            float dx = (x + 0.5f) - cx;
            if (dx * dx + dy * dy <= r2) {
                row[x] = col;
            }
        }
    }
}

struct ToneVoice {
    bool active = false;
    float phase = 0.0f;
    float freqHz = 440.0f;
    float remainSec = 0.0f;
    float totalSec = 0.1f;
};

void triggerTone(ToneVoice &v, float freqHz, float durSec) {
    v.active = true;
    v.phase = 0.0f;
    v.freqHz = freqHz;
    v.remainSec = durSec;
    v.totalSec = durSec;
}

void pumpAudio(ToneVoice &v) {
    size_t avail = of_game_audio_available_frames();
    if (avail < 256) return;
    static int16_t buf[1024 * 2];
    size_t frames = std::min<size_t>(512, avail);
    const float invSr = 1.0f / static_cast<float>(OF_GAME_AUDIO_SAMPLE_RATE);
    for (size_t i = 0; i < frames; ++i) {
        int16_t sample = 0;
        if (v.active && v.remainSec > 0.0f) {
            float env = v.remainSec / std::max(0.001f, v.totalSec);
            float wave = std::sin(v.phase * 6.2831853f);
            sample = static_cast<int16_t>(wave * env * 6500.0f);
            v.phase += v.freqHz * invSr;
            if (v.phase >= 1.0f) v.phase -= 1.0f;
            v.remainSec -= invSr;
            if (v.remainSec <= 0.0f) v.active = false;
        }
        buf[i * 2] = sample;
        buf[i * 2 + 1] = sample;
    }
    of_game_audio_write_s16(buf, frames);
}

struct TouchSlot {
    bool down = false;
    float x = 0.0f;
    float y = 0.0f;
};

} // namespace

int main(int /*argc*/, char ** /*argv*/) {
    if (!of_game_init()) {
        std::fprintf(stderr, "[starter-native-game] of_game_init failed\n");
        return 1;
    }
    of_game_set_immersive(true);

    const int W = of_game_width();
    const int H = of_game_height();

    TouchSlot touches[OF_GAME_MAX_TOUCH_SLOTS]{};
    float leftPadY = H * 0.5f;
    float rightPadY = H * 0.5f;
    const float padH = std::max(44.0f, H * 0.28f);
    const float padW = 12.0f;

    float bx = W * 0.5f;
    float by = H * 0.5f;
    float bvx = 260.0f;
    float bvy = 145.0f;
    int leftScore = 0;
    int rightScore = 0;
    bool paused = false;
    ToneVoice voice;

    int64_t prevNs = nowMonotonicNs();
    while (!of_game_should_quit()) {
        OfGameEvent ev{};
        while (of_game_poll_event(&ev)) {
            if (ev.type == OF_GAME_EVENT_SHUTDOWN || ev.type == OF_GAME_EVENT_NAVIGATE_BACK) {
                of_game_request_exit();
                goto done;
            } else if (ev.type == OF_GAME_EVENT_LIFECYCLE_SHOW) {
                paused = !ev.visible;
            } else if (ev.type == OF_GAME_EVENT_KEY) {
                if (ev.keyDown && std::strcmp(ev.keyName, "PEN_TIP") == 0) {
                    bvx *= 1.12f;
                    triggerTone(voice, 660.0f, 0.09f);
                } else if (ev.keyDown && std::strcmp(ev.keyName, "FUNC") == 0) {
                    paused = !paused;
                }
            } else if (ev.type == OF_GAME_EVENT_TOUCH && ev.pointerSlot < OF_GAME_MAX_TOUCH_SLOTS) {
                auto &s = touches[ev.pointerSlot];
                s.down = (ev.touchPhase == OF_GAME_TOUCH_DOWN || ev.touchPhase == OF_GAME_TOUCH_MOVE);
                s.x = ev.x;
                s.y = ev.y;
            }
        }

        int64_t curNs = nowMonotonicNs();
        float dt = std::min(0.05f, std::max(0.001f, static_cast<float>(curNs - prevNs) / 1e9f));
        prevNs = curNs;

        if (!paused) {
            bool leftTouched = false;
            bool rightTouched = false;
            for (uint32_t i = 0; i < OF_GAME_MAX_TOUCH_SLOTS; ++i) {
                if (!touches[i].down) continue;
                if (touches[i].x < W * 0.5f) {
                    leftPadY = std::clamp(touches[i].y, padH * 0.5f + 4.0f, H - padH * 0.5f - 4.0f);
                    leftTouched = true;
                } else {
                    rightPadY = std::clamp(touches[i].y, padH * 0.5f + 4.0f, H - padH * 0.5f - 4.0f);
                    rightTouched = true;
                }
            }
            if (!leftTouched) {
                leftPadY += (by - leftPadY) * std::min(1.0f, dt * 4.2f);
            }
            if (!rightTouched) {
                rightPadY += (by - rightPadY) * std::min(1.0f, dt * 4.2f);
            }

            bx += bvx * dt;
            by += bvy * dt;

            if (by < 10.0f) {
                by = 10.0f;
                bvy = std::abs(bvy);
                triggerTone(voice, 360.0f, 0.05f);
            } else if (by > H - 10.0f) {
                by = H - 10.0f;
                bvy = -std::abs(bvy);
                triggerTone(voice, 360.0f, 0.05f);
            }

            if (bx <= 38.0f && bvx < 0.0f && std::abs(by - leftPadY) <= padH * 0.5f + 8.0f) {
                bx = 38.0f;
                bvx = std::min(520.0f, std::abs(bvx) * 1.04f);
                bvy += (by - leftPadY) * 2.2f;
                triggerTone(voice, 540.0f, 0.08f);
            } else if (bx >= W - 38.0f && bvx > 0.0f && std::abs(by - rightPadY) <= padH * 0.5f + 8.0f) {
                bx = W - 38.0f;
                bvx = -std::min(520.0f, std::abs(bvx) * 1.04f);
                bvy += (by - rightPadY) * 2.2f;
                triggerTone(voice, 620.0f, 0.08f);
            } else if (bx < 0.0f) {
                rightScore++;
                bx = W * 0.5f;
                by = H * 0.5f;
                bvx = 260.0f;
                bvy = 120.0f;
                triggerTone(voice, 220.0f, 0.16f);
            } else if (bx > W) {
                leftScore++;
                bx = W * 0.5f;
                by = H * 0.5f;
                bvx = -260.0f;
                bvy = -120.0f;
                triggerTone(voice, 220.0f, 0.16f);
            }
        }

        pumpAudio(voice);

        uint32_t *fb = of_game_backbuffer_argb32();
        if (fb) {
            // Pure black background
            std::memset(fb, 0, static_cast<size_t>(W) * static_cast<size_t>(H) * 4u);

            // Center dashed divider & border lines
            for (int y = 8; y < H - 8; y += 18) {
                fillRect(fb, W, H, W / 2 - 2, y, 4, 10, argb(255, 60, 72, 92));
            }
            fillRect(fb, W, H, 0, 0, W, 2, argb(255, 45, 55, 72));
            fillRect(fb, W, H, 0, H - 2, W, 2, argb(255, 45, 55, 72));

            // Paddles
            fillRect(fb, W, H, 20, static_cast<int>(leftPadY - padH * 0.5f),
                     static_cast<int>(padW), static_cast<int>(padH), argb(255, 77, 166, 255));
            fillRect(fb, W, H, W - 20 - static_cast<int>(padW), static_cast<int>(rightPadY - padH * 0.5f),
                     static_cast<int>(padW), static_cast<int>(padH), argb(255, 255, 95, 109));

            // Ball
            fillCircle(fb, W, H, bx, by, 7.0f, argb(255, 100, 245, 210));

            // Active touch indicators (demonstrates 5-slot multi-touch)
            for (uint32_t i = 0; i < OF_GAME_MAX_TOUCH_SLOTS; ++i) {
                if (touches[i].down) {
                    fillCircle(fb, W, H, touches[i].x, touches[i].y, 12.0f, argb(255, 255, 214, 102));
                }
            }

            // Score pips near top center
            for (int i = 0; i < std::min(10, leftScore); ++i) {
                fillRect(fb, W, H, W / 2 - 24 - i * 12, 12, 8, 8, argb(255, 77, 166, 255));
            }
            for (int i = 0; i < std::min(10, rightScore); ++i) {
                fillRect(fb, W, H, W / 2 + 16 + i * 12, 12, 8, 8, argb(255, 255, 95, 109));
            }

            of_game_present_software();
        }

        usleep(15000);
    }

done:
    of_game_shutdown();
    return 0;
}
