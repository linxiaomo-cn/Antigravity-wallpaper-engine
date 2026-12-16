// EPIC DESTINY 4-ACT CINEMA SYMPHONIC SCORE & ANIME BLADE SFX ENGINE (V4 Acoustic Master)
// Style: Hiroyuki Sawano x Hans Zimmer (Interstellar/Dune) x HOYO-MiX (Honkai: Star Rail)
// Key: D Minor (Dark Fate / Harmonic Minor) -> Transcendent D Major 9 Picardy-Third Dawn!
// Acoustic Physics Upgrade (zero Casio/organ staticity):
//   - 10-Voice Bowed Hollywood String Section (asynchronous onset, micro-drift, woody body EQ + rosin bite)
//   - True Cinema Low Brass & Heroic French Horns (dynamic envelope-tracked 2-pole LPF + horn-flare saturation)
//   - 10-Voice Airy Cathedral Choir (wide natural formant resonators + formant-filtered human breath + stereo spread)
//   - Resonant Concert Grand Piano (stiff-string inharmonicity, soft felt hammer thud, deep D2 bass weight)
//   - Driving Cinema Percussion (Gran Cassa, Taiko, Syncopated War Toms, Zimmer Clockwork Anvil/Rim, Silky Cymbals)
//   - 180ms 94%-Wet-Ducked Vacuum Silence + Visceral Ufotable Dual Cross-Slash + 8-Channel FDN Concert Hall!

using System;
using System.IO;

namespace AntigravityAudioComposer
{
    internal static class Program
    {
        private const int SR = 48000;
        private const double DURATION = 15.6;
        private const int TOTAL_SAMPLES = (int)(SR * DURATION);
        private const double TWO_PI = Math.PI * 2.0;

        private static double[] _dryL = new double[TOTAL_SAMPLES];
        private static double[] _dryR = new double[TOTAL_SAMPLES];
        private static double[] _revSendL = new double[TOTAL_SAMPLES];
        private static double[] _revSendR = new double[TOTAL_SAMPLES];
        private static double[] _delSendL = new double[TOTAL_SAMPLES];
        private static double[] _delSendR = new double[TOTAL_SAMPLES];

        private static uint _rngState = 2947183593u;
        private static double RandSigned()
        {
            uint x = _rngState;
            x ^= x << 13;
            x ^= x >> 17;
            x ^= x << 5;
            _rngState = x;
            return (x / 2147483648.0) - 1.0;
        }

        private static double MidiToHz(double midi) { return 440.0 * Math.Pow(2.0, (midi - 69.0) / 12.0); }
        private static double Clamp01(double v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
        private static double Smoothstep(double e0, double e1, double x)
        {
            double t = Clamp01((x - e0) / (e1 - e0));
            return t * t * (3.0 - 2.0 * t);
        }

        // TOTAL 180ms DRAMATIC ORCHESTRAL VACUUM SILENCE (5.20s -> 5.38s)!!
        // Kills all sustained orchestra instantly right before Hakimi's vertical slash!
        private static double GetOrchestraGate(double t)
        {
            if (t >= 5.16 && t < 5.38)
            {
                return 1.0 - Smoothstep(5.16, 5.21, t);
            }
            return 1.0;
        }

        private static void AddSample(int i, double l, double r, double revSend, double delSend)
        {
            if (i < 0 || i >= TOTAL_SAMPLES) return;
            _dryL[i] += l;
            _dryR[i] += r;
            if (revSend > 0.0) { _revSendL[i] += l * revSend; _revSendR[i] += r * revSend; }
            if (delSend > 0.0) { _delSendL[i] += l * delSend; _delSendR[i] += r * delSend; }
        }

        private static void PanGains(double pan, out double gL, out double gR)
        {
            double angle = (pan * 0.5 + 0.5) * (Math.PI * 0.5);
            gL = Math.Cos(angle);
            gR = Math.Sin(angle);
        }

        // =====================================================================
        // 1. DEEP CINEMA SUB-BASS PULSE / GRAVITY PEDAL (Pure Chest Weight < 110Hz)
        // =====================================================================
        private static void AddCinemaSubPedal(
            double startSec, double durSec, double midi, double amp,
            double attackSec, double releaseSec, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + durSec + releaseSec) * SR));
            double f0 = MidiToHz(midi);
            double ph = 0.0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                double lt = t - startSec;
                double env = 1.0;
                if (lt < attackSec) env = Smoothstep(0.0, attackSec, lt);
                else if (lt > durSec) env = 1.0 - Smoothstep(durSec, durSec + releaseSec, lt);
                if (env <= 0.00001) continue;

                ph += f0 / SR; if (ph >= 1.0) ph -= 1.0;
                double p = ph * TWO_PI;
                // Deep pure sub fundamental + warm analog 2nd harmonic so laptop speakers feel it too!
                double sig = (Math.Sin(p) * 0.85 + Math.Sin(2.0 * p) * 0.32 + Math.Sin(3.0 * p) * 0.08) * amp * env * gate;
                AddSample(i, sig * 0.72, sig * 0.72, 0.14, 0.0);
            }
        }

        // =====================================================================
        // 2. DISTANT CATHEDRAL FATE BELL (Dark Bronze Minor-Third Destiny Toll)
        // =====================================================================
        private static void AddFateBell(double startSec, double midi, double amp, double pan)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 4.4) * SR));
            double f0 = MidiToHz(midi);
            double gL, gR; PanGains(pan, out gL, out gR);

            double[] ratios  = new double[] { 0.5,  1.0,  1.189, 1.500, 2.000, 2.756 };
            double[] weights = new double[] { 0.62, 1.00, 0.42,  0.34,  0.38,  0.14  };
            double[] decays  = new double[] { 3.1,  2.3,  1.35,  1.10,  0.80,  0.38  };
            double lp = 0.0;

            for (int i = s0; i < s1; i++)
            {
                double lt = (i - s0) / (double)SR;
                double att = lt < 0.006 ? (lt / 0.006) : 1.0;
                double sig = 0.0;
                for (int k = 0; k < ratios.Length; k++)
                {
                    double fk = f0 * ratios[k];
                    if (fk > 11000.0) continue;
                    sig += Math.Sin(TWO_PI * fk * lt) * weights[k] * Math.Exp(-lt / decays[k]);
                }
                if (lt < 0.035) sig += RandSigned() * Math.Exp(-lt * 140.0) * 0.12;
                // Warm cathedral distance rolloff
                lp += 0.28 * (sig - lp);
                double s = lp * att * amp * 0.48;
                AddSample(i, s * gL, s * gR, 0.92, 0.20);
            }
        }

        // =====================================================================
        // 3. WARM CONCERT GRAND PIANO (Real Felt Hammer + Stiff-String Inharmonicity)
        // =====================================================================
        private static void AddGrandPiano(
            double startSec, double midi, double amp, double decaySec,
            double pan, double brightness, double revSend, double delSend, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + decaySec * 3.8) * SR));
            double f0 = MidiToHz(midi);
            double gL, gR; PanGains(pan, out gL, out gR);

            // Real piano string inharmonicity B (higher for bass/treble) & dual-stage decay
            double B = 0.00024;
            int maxH = Math.Min(9, Math.Max(3, (int)(9500.0 / f0)));
            double lpHam = 0.0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                double lt = (i - s0) / (double)SR;
                double att = lt < 0.0055 ? (lt / 0.0055) : 1.0;

                // Dual-rate grand piano envelope: initial hammer strike bloom + long singing soundboard sustain
                double fastEnv = 0.42 * Math.Exp(-lt / (decaySec * 0.24));
                double slowEnv = 0.58 * Math.Exp(-lt / decaySec);
                double baseEnv = fastEnv + slowEnv;
                if (baseEnv < 0.00015) break;

                double sig = 0.0;
                for (int h = 1; h <= maxH; h++)
                {
                    double fh = f0 * h * Math.Sqrt(1.0 + B * h * h);
                    if (fh > 13000.0) break;
                    // Soft felt hammer naturally rolls off upper harmonics rapidly
                    double hDecay = Math.Exp(-lt / (decaySec / (1.0 + (h - 1) * 0.46)));
                    double hAmp = (h == 1 ? 1.0 : Math.Pow(1.0 / h, 1.18 - 0.22 * brightness)) * hDecay;
                    // Subtle unison string beating (2 strings per note)
                    double s1v = Math.Sin(TWO_PI * fh * lt);
                    double s2v = Math.Sin(TWO_PI * fh * 1.00055 * lt + 0.6);
                    sig += (s1v * 0.56 + s2v * 0.44) * hAmp;
                }

                // Soft wooden felt hammer thud (adds tactile realism!)
                if (lt < 0.032)
                {
                    double hNoise = RandSigned() * Math.Exp(-lt * 165.0);
                    lpHam += 0.14 * (hNoise - lpHam);
                    sig += lpHam * 0.48 + Math.Sin(TWO_PI * 165.0 * lt) * Math.Exp(-lt * 180.0) * 0.16;
                }

                double outS = sig * att * baseEnv * amp * gate * 0.52;
                AddSample(i, outS * gL, outS * gR, revSend, delSend);
            }
        }

        // =====================================================================
        // 4. LUSH HOLLYWOOD BOWED STRING SECTION (8-Voice Ensemble + Woody Body + Rosin!)
        //    Eliminates static organ feel via asynchronous onset, micro-drift & warm body LPF!
        // =====================================================================
        private static void AddLushStringPadNote(
            double startSec, double durSec, double midi, double amp,
            double attackSec, double releaseSec, double warmth, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + durSec + releaseSec + 0.05) * SR));
            double f0 = MidiToHz(midi);

            // 8 real orchestral string players with staggered bow starts, natural pitch spread & stereo stage!
            double[] det   = new double[] { -0.0068, -0.0044, -0.0023, -0.0007, 0.0008, 0.0025, 0.0047, 0.0072 };
            double[] pans  = new double[] { -0.82,   -0.58,   -0.34,   -0.12,   0.14,   0.36,   0.60,   0.84   };
            double[] delay = new double[] {  0.000,   0.014,   0.006,   0.022,  0.010,  0.018,  0.004,  0.026  };
            double[] vibR  = new double[] {  4.8,     5.2,     5.5,     5.0,    5.7,    4.9,    5.4,    5.1    };
            double[] ph    = new double[] {  0.05,    0.19,    0.31,    0.47,   0.62,   0.74,   0.85,   0.93   };
            double lpL = 0, lp2L = 0, lpR = 0, lp2R = 0, bpAir = 0, lpAir = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                double ltAll = t - startSec;
                double sumL = 0, sumR = 0;
                double activeEnv = 0.0;

                for (int v = 0; v < 8; v++)
                {
                    double lt = ltAll - delay[v];
                    if (lt < 0.0) continue;
                    double env = 1.0;
                    if (lt < attackSec) env = Smoothstep(0.0, attackSec, lt);
                    else if (lt > durSec) env = 1.0 - Smoothstep(durSec, durSec + releaseSec, lt);
                    if (env <= 0.00001) continue;
                    activeEnv += env;

                    double vib = 1.0 + 0.0045 * Smoothstep(0.18, 0.85, lt) * Math.Sin(TWO_PI * vibR[v] * lt + v * 1.9);
                    double f = f0 * (1.0 + det[v]) * vib;
                    ph[v] += f / SR; if (ph[v] >= 1.0) ph[v] -= 1.0;

                    // Warm bowed sawtooth via smoothed phase (eliminates sterile sine-organ sound!)
                    double saw = 2.0 * ph[v] - 1.0;
                    // Gentle bow-shape waveshaping: emphasizes warm fundamental + mellow odd/even string spectrum
                    double bowed = saw * 0.68 + Math.Sin(ph[v] * TWO_PI) * 0.42;

                    double gL, gR; PanGains(pans[v], out gL, out gR);
                    sumL += bowed * env * gL;
                    sumR += bowed * env * gR;
                }
                if (activeEnv <= 0.0001) continue;
                sumL *= 0.14; sumR *= 0.14;

                // Subtle bow-hair rosin air shimmer around 3.2kHz
                double n = RandSigned();
                double airF = 2.0 * Math.Sin(Math.PI * 3200.0 / SR);
                lpAir += airF * bpAir;
                bpAir += airF * (n - lpAir - 0.65 * bpAir);
                double rosin = bpAir * (activeEnv * 0.125) * 0.028;

                // Silky 2-pole wooden-body low-pass filter (removes ALL harsh buzz!)
                double cutoff = 950.0 + (1.0 - warmth) * 2600.0;
                double alpha = 1.0 - Math.Exp(-TWO_PI * Math.Min(0.40, cutoff / SR));
                lpL += alpha * ((sumL + rosin) - lpL);
                lp2L += alpha * (lpL - lp2L);
                lpR += alpha * ((sumR - rosin) - lpR);
                lp2R += alpha * (lpR - lp2R);

                double g = amp * gate;
                AddSample(i, lp2L * g, lp2R * g, 0.78, 0.08);
            }
        }

        // =====================================================================
        // 5. SOARING HEROIC ORCHESTRAL MELODY (Violins + Violas + French Horn Lead!)
        //    Expressive portamento glide, lush ensemble bow bloom, zero organ flatness!
        // =====================================================================
        private static void AddHeroicOrchestraMelody(
            double[] times, double[] midis, double[] durs, double[] vels,
            double amp, bool addHornDoubling, bool obeyGate)
        {
            if (times.Length == 0) return;
            double startAll = times[0];
            double endAll = times[times.Length - 1] + durs[times.Length - 1] + 1.3;
            int s0 = Math.Max(0, (int)(startAll * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)(endAll * SR));

            double curFreq = MidiToHz(midis[0]);
            double[] det = new double[] { -0.0056, -0.0030, -0.0011, 0.0010, 0.0031, 0.0058 };
            double[] pans = new double[] { -0.68, -0.40, -0.14, 0.14, 0.42, 0.70 };
            double[] phHi = new double[] { 0.03, 0.21, 0.39, 0.56, 0.73, 0.91 };
            double[] phLo = new double[] { 0.12, 0.34, 0.51, 0.68, 0.84, 0.97 };
            double lpL = 0, lp2L = 0, lpR = 0, lp2R = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                int idx = -1;
                for (int n = 0; n < times.Length; n++)
                {
                    if (t >= times[n] && t <= times[n] + durs[n] + 0.55) idx = n;
                }
                if (idx < 0) continue;

                double nt = t - times[idx];
                double dur = durs[idx];
                double vel = vels[idx];
                double targetFreq = MidiToHz(midis[idx]);
                // Expressive violin portamento glide (42ms)
                curFreq += (targetFreq - curFreq) * (1.0 - Math.Exp(-1.0 / (0.042 * SR)));

                // Emotional bow swell (quick expressive attack, gentle mid-note swell, graceful tail)
                double env = 1.0;
                if (nt < 0.075) env = Smoothstep(0.0, 0.075, nt);
                if (nt > dur) env *= (1.0 - Smoothstep(dur, dur + 0.55, nt));
                if (env <= 0.00001) continue;
                double phraseSwell = 0.84 + 0.26 * Math.Sin(Clamp01(nt / Math.Max(0.15, dur)) * Math.PI);

                double vib = 1.0 + 0.0058 * Smoothstep(0.10, 0.38, nt) * Math.Sin(TWO_PI * 5.65 * nt);
                double sumL = 0, sumR = 0;

                for (int v = 0; v < 6; v++)
                {
                    double fHi = curFreq * (1.0 + det[v]) * vib;
                    double fLo = fHi * 0.5;
                    phHi[v] += fHi / SR; if (phHi[v] >= 1.0) phHi[v] -= 1.0;
                    phLo[v] += fLo / SR; if (phLo[v] >= 1.0) phLo[v] -= 1.0;

                    double sawHi = (2.0 * phHi[v] - 1.0) * 0.58 + Math.Sin(phHi[v] * TWO_PI) * 0.48;
                    double sawLo = (2.0 * phLo[v] - 1.0) * 0.62 + Math.Sin(phLo[v] * TWO_PI) * 0.45;
                    // Optional heroic French Horn brass warmth doubling the lower octave!
                    double hornLo = addHornDoubling ? Math.Tanh(sawLo * 1.65) * 0.52 : 0.0;

                    double sigV = sawHi * 0.66 + sawLo * 0.46 + hornLo;
                    double gL, gR; PanGains(pans[v], out gL, out gR);
                    sumL += sigV * gL;
                    sumR += sigV * gR;
                }
                sumL *= 0.17; sumR *= 0.17;

                // Dynamic warmth filter opens with velocity & bow swell
                double cutoff = 1850.0 + vel * 2100.0 * phraseSwell;
                double alpha = 1.0 - Math.Exp(-TWO_PI * Math.Min(0.42, cutoff / SR));
                lpL += alpha * (sumL - lpL); lp2L += alpha * (lpL - lp2L);
                lpR += alpha * (sumR - lpR); lp2R += alpha * (lpR - lp2R);

                double g = amp * vel * env * phraseSwell * gate;
                AddSample(i, lp2L * g, lp2R * g, 0.72, 0.16);
            }
        }

        // =====================================================================
        // 6. ROARING CINEMA LOW BRASS "BRAAAM" & NOBLE SOLO FRENCH HORN
        //    (Filtered Detuned Saw + Dynamic Lip-Flare LPF + Warm Bore Saturation!)
        // =====================================================================
        private static void AddCinemaBrass(
            double startSec, double durSec, double midi, double amp,
            double attackSec, double releaseSec, double snarl, double pan, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + durSec + releaseSec) * SR));
            double f0 = MidiToHz(midi);
            double gL, gR; PanGains(pan, out gL, out gR);

            double[] det = new double[] { -0.0052, -0.0021, -0.0005, 0.0012, 0.0028, 0.0055 };
            double[] ph  = new double[] { 0.02, 0.18, 0.37, 0.55, 0.73, 0.89 };
            double lp1 = 0, lp2 = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                double lt = t - startSec;
                double env = 1.0;
                if (lt < attackSec) env = Smoothstep(0.0, attackSec, lt);
                else if (lt > durSec) env = 1.0 - Smoothstep(durSec, durSec + releaseSec, lt);
                if (env <= 0.00001) continue;

                // Authentic horn/trombone dynamic brass flare: surges open on attack, settles to golden sustain!
                double flare = Smoothstep(0.0, Math.Max(0.06, attackSec * 1.15), lt)
                             * (0.45 + 0.55 * Math.Exp(-lt * 1.55));

                double raw = 0.0;
                for (int v = 0; v < 6; v++)
                {
                    double f = f0 * (1.0 + det[v]);
                    ph[v] += f / SR; if (ph[v] >= 1.0) ph[v] -= 1.0;
                    // Asymmetric brass lip pulse-saw waveform (rich fundamental + roaring lower-mid growl!)
                    double saw = 2.0 * ph[v] - 1.0;
                    double sq  = ph[v] < 0.38 ? 0.55 : -0.35;
                    raw += saw * 0.72 + sq * 0.28;
                }
                raw *= 0.17;

                // Dynamic 2-pole horn bell filter (never exceeds 2.6kHz so it ROARS warmly, never buzzes!)
                double cutoff = 210.0 + snarl * (780.0 + 1650.0 * flare);
                double alpha = 1.0 - Math.Exp(-TWO_PI * Math.Min(0.36, cutoff / SR));
                lp1 += alpha * (raw - lp1);
                lp2 += alpha * (lp1 - lp2);

                // Warm analog brass-bore saturation
                double sat = Math.Tanh(lp2 * (1.35 + 1.15 * snarl * flare)) * amp * env * gate;
                AddSample(i, sat * gL, sat * gR, 0.58, 0.0);
            }
        }

        // =====================================================================
        // 7. 10-VOICE AIRY CATHEDRAL EPIC CHOIR (Wide Natural Formants + Human Breath!)
        //    Warm, haunting, angel-to-cathedral timbre — ZERO nasal talkbox/organ artifact!
        // =====================================================================
        private static void AddAiryEpicChoir(
            double startSec, double durSec, double midi, double amp,
            double attackSec, double releaseSec, double vowelOpen, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + durSec + releaseSec + 0.05) * SR));
            double f0 = MidiToHz(midi);

            // 10 stereo choral singers with natural pitch & timing humanization
            double[] det  = new double[] { -0.0082, -0.0061, -0.0040, -0.0022, -0.0007, 0.0008, 0.0024, 0.0042, 0.0064, 0.0085 };
            double[] pans = new double[] { -0.90, 0.88, -0.68, 0.66, -0.46, 0.48, -0.26, 0.28, -0.78, 0.76 };
            double[] dly  = new double[] { 0.000, 0.012, 0.024, 0.006, 0.018, 0.009, 0.028, 0.015, 0.004, 0.021 };
            double[] ph   = new double[] { 0.03, 0.14, 0.27, 0.38, 0.49, 0.61, 0.72, 0.81, 0.90, 0.96 };

            // Natural wide-Q vocal formants ("OOOH" -> grand cathedral "AAAH")
            double f1Hz = 340.0 + vowelOpen * 350.0;
            double f2Hz = 760.0 + vowelOpen * 390.0;
            double f3Hz = 2450.0 + vowelOpen * 250.0;
            double c1 = 2.0 * Math.Sin(Math.PI * f1Hz / SR);
            double c2 = 2.0 * Math.Sin(Math.PI * f2Hz / SR);
            double c3 = 2.0 * Math.Sin(Math.PI * f3Hz / SR);

            double lp1L = 0, bp1L = 0, lp2L = 0, bp2L = 0, lp3L = 0, bp3L = 0;
            double lp1R = 0, bp1R = 0, lp2R = 0, bp2R = 0, lp3R = 0, bp3R = 0;
            double smoothL = 0, smoothR = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                double ltAll = t - startSec;
                double srcL = 0, srcR = 0;
                double active = 0;

                for (int v = 0; v < 10; v++)
                {
                    double lt = ltAll - dly[v];
                    if (lt < 0.0) continue;
                    double env = 1.0;
                    if (lt < attackSec) env = Smoothstep(0.0, attackSec, lt);
                    else if (lt > durSec) env = 1.0 - Smoothstep(durSec, durSec + releaseSec, lt);
                    if (env <= 0.00001) continue;
                    active += env;

                    double vib = 1.0 + 0.0050 * Smoothstep(0.20, 0.95, lt) * Math.Sin(TWO_PI * (4.7 + v * 0.17) * lt + v * 1.4);
                    double f = f0 * (1.0 + det[v]) * vib;
                    ph[v] += f / SR; if (ph[v] >= 1.0) ph[v] -= 1.0;

                    // Soft warm glottal vocal wave (saw + sine blend) + rich human breathiness!
                    double saw = 2.0 * ph[v] - 1.0;
                    double glot = saw * 0.55 + Math.Sin(ph[v] * TWO_PI) * 0.50 + RandSigned() * 0.14;

                    double gL, gR; PanGains(pans[v], out gL, out gR);
                    srcL += glot * env * gL;
                    srcR += glot * env * gR;
                }
                if (active <= 0.0001) continue;
                srcL *= 0.14; srcR *= 0.14;

                // WIDE natural vocal tract damping (0.48 / 0.44 / 0.52 = lush velvet choir, zero nasal resonance!)
                lp1L += c1 * bp1L; bp1L += c1 * (srcL - lp1L - 0.48 * bp1L);
                lp2L += c2 * bp2L; bp2L += c2 * (srcL - lp2L - 0.44 * bp2L);
                lp3L += c3 * bp3L; bp3L += c3 * (srcL - lp3L - 0.52 * bp3L);

                lp1R += c1 * bp1R; bp1R += c1 * (srcR - lp1R - 0.48 * bp1R);
                lp2R += c2 * bp2R; bp2R += c2 * (srcR - lp2R - 0.44 * bp2R);
                lp3R += c3 * bp3R; bp3R += c3 * (srcR - lp3R - 0.52 * bp3R);

                double rawL = bp1L * 0.62 + bp2L * 0.32 + bp3L * 0.16;
                double rawR = bp1R * 0.62 + bp2R * 0.32 + bp3R * 0.16;
                // Silky hall top-end polish
                smoothL += 0.36 * (rawL - smoothL);
                smoothR += 0.36 * (rawR - smoothR);

                double g = amp * gate;
                AddSample(i, smoothL * g, smoothR * g, 0.88, 0.0);
            }
        }

        // =====================================================================
        // 8. AGGRESSIVE CELLO/VIOLA SPICCATO OSTINATO (Woody Bow Bite & Urgency!)
        // =====================================================================
        private static void AddSpiccatoBowHit(double startSec, double midi, double amp, double pan, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 0.24) * SR));
            double f0 = MidiToHz(midi);
            double gL, gR; PanGains(pan, out gL, out gR);
            double[] det = new double[] { -0.0045, -0.0014, 0.0016, 0.0048 };
            double[] ph = new double[] { 0.1, 0.35, 0.62, 0.84 };
            double lp1 = 0, lp2 = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;

                double lt = (i - s0) / (double)SR;
                double att = lt < 0.011 ? (lt / 0.011) : 1.0;
                double env = att * Math.Exp(-lt * 12.0);
                if (env < 0.0002) break;

                double sum = 0.0;
                for (int v = 0; v < 4; v++)
                {
                    ph[v] += (f0 * (1.0 + det[v])) / SR; if (ph[v] >= 1.0) ph[v] -= 1.0;
                    sum += (2.0 * ph[v] - 1.0);
                }
                sum *= 0.25;
                // Aggressive rosin bow-scrape attack
                if (lt < 0.024) sum += RandSigned() * Math.Exp(-lt * 145.0) * 0.28;

                double cutoff = 1100.0 + 2100.0 * Math.Exp(-lt * 16.0);
                double alpha = 1.0 - Math.Exp(-TWO_PI * Math.Min(0.38, cutoff / SR));
                lp1 += alpha * (sum - lp1); lp2 += alpha * (lp1 - lp2);

                double s = lp2 * env * amp * gate * 0.62;
                AddSample(i, s * gL, s * gR, 0.44, 0.0);
            }
        }

        // =====================================================================
        // 9. CINEMA WAR PERCUSSION (Taiko/Gran Cassa, War Toms, Clockwork Rim/Anvil, Cymbals!)
        // =====================================================================
        private static void AddEpicTaikoBoom(double startSec, double amp, double pitchHz, double pan)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 1.85) * SR));
            bool preSlash = startSec < 5.25;
            double gL, gR; PanGains(pan, out gL, out gR);
            double ph1 = 0, ph2 = 0, lpN = 0, lpN2 = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = preSlash ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;
                double lt = (i - s0) / (double)SR;
                double att = lt < 0.0025 ? (lt / 0.0025) : 1.0;

                double f1 = pitchHz * (1.0 + 1.55 * Math.Exp(-lt * 18.0));
                double f2 = pitchHz * 1.58 * (1.0 + 0.85 * Math.Exp(-lt * 25.0));
                ph1 += f1 / SR; ph2 += f2 / SR;

                double skin = Math.Sin(TWO_PI * ph1) * Math.Exp(-lt * 2.2) * 0.92
                            + Math.Sin(TWO_PI * ph2) * Math.Exp(-lt * 6.8) * 0.36;

                double n = RandSigned();
                lpN += 0.26 * (n - lpN);
                lpN2 += 0.10 * (lpN - lpN2);
                double hit = lpN * Math.Exp(-lt * 34.0) * 0.82 + lpN2 * Math.Exp(-lt * 10.5) * 0.62;

                double sig = Math.Tanh((skin + hit) * 1.38) * att * amp * gate * 0.80;
                AddSample(i, sig * gL, sig * gR, 0.50, 0.0);
            }
        }

        private static void AddWarTomHit(double startSec, double amp, double pitchHz, double pan)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 0.42) * SR));
            bool preSlash = startSec < 5.25;
            double gL, gR; PanGains(pan, out gL, out gR);
            double ph = 0, lp = 0;

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = preSlash ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;
                double lt = (i - s0) / (double)SR;
                double att = lt < 0.002 ? (lt / 0.002) : 1.0;
                double f = pitchHz * (1.0 + 0.92 * Math.Exp(-lt * 30.0));
                ph += f / SR;
                double body = Math.Sin(TWO_PI * ph) * Math.Exp(-lt * 9.5);
                double n = RandSigned();
                lp += 0.38 * (n - lp);
                double snap = lp * Math.Exp(-lt * 48.0) * 0.62;

                double sig = Math.Tanh((body + snap) * 1.28) * att * amp * gate * 0.56;
                AddSample(i, sig * gL, sig * gR, 0.40, 0.0);
            }
        }

        // Crisp Zimmer/Sawano Clockwork Rim / Metallic Stick Pulse (adds razor urgency & groove!)
        private static void AddClockworkPulse(double startSec, double amp, double pan, bool metallicAccent)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 0.14) * SR));
            double gL, gR; PanGains(pan, out gL, out gR);
            double lp = 0;

            for (int i = s0; i < s1; i++)
            {
                double lt = (i - s0) / (double)SR;
                double n = RandSigned();
                lp += 0.45 * (n - lp);
                double hp = n - lp;
                double tick = hp * Math.Exp(-lt * 85.0) * 0.65
                            + Math.Sin(TWO_PI * (metallicAccent ? 1840.0 : 880.0) * lt) * Math.Exp(-lt * 55.0) * 0.35;
                if (metallicAccent)
                    tick += Math.Sin(TWO_PI * 3120.0 * lt) * Math.Exp(-lt * 32.0) * 0.28;

                double s = tick * amp * 0.55;
                AddSample(i, s * gL, s * gR, 0.32, 0.0);
            }
        }

        private static void AddSilkyCymbalCrash(double startSec, double amp, bool withAnvil)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 3.0) * SR));
            double lp1L = 0, lp2L = 0, lp1R = 0, lp2R = 0;
            double[] anvilHz = new double[] { 1175.0, 1865.0, 2960.0, 4435.0 };

            for (int i = s0; i < s1; i++)
            {
                double lt = (i - s0) / (double)SR;
                double att = lt < 0.006 ? (lt / 0.006) : 1.0;

                // 2-pole high-pass (>3.8kHz) for silky orchestral Zildjian shimmer, zero harsh hiss!
                double nL = RandSigned(); double nR = RandSigned();
                lp1L += 0.42 * (nL - lp1L); double hp1L = nL - lp1L;
                lp2L += 0.42 * (hp1L - lp2L); double hpL = hp1L - lp2L;

                lp1R += 0.42 * (nR - lp1R); double hp1R = nR - lp1R;
                lp2R += 0.42 * (hp1R - lp2R); double hpR = hp1R - lp2R;

                double cymEnv = Math.Exp(-lt * 1.25) * 0.30 + Math.Exp(-lt * 6.5) * 0.22;
                double anv = 0.0;
                if (withAnvil && lt < 0.85)
                {
                    for (int k = 0; k < anvilHz.Length; k++)
                        anv += Math.Sin(TWO_PI * anvilHz[k] * lt) * Math.Exp(-lt * (6.0 + k * 2.5)) * (0.24 / (k + 1));
                }

                AddSample(i, (hpL * cymEnv + anv) * att * amp, (hpR * cymEnv + anv) * att * amp, 0.72, 0.0);
            }
        }

        // Dramatic Reverse Suction Riser + Sub-Lift leading straight into the 5.20s Vacuum Silence!
        private static void AddReverseSuctionRiser(double startSec, double peakSec, double amp)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)(peakSec * SR));
            double lp = 0, bp = 0, subPh = 0;

            for (int i = s0; i < s1; i++)
            {
                double p = (i - s0) / (double)Math.Max(1, s1 - s0);
                double env = Math.Pow(p, 2.7) * (1.0 - Smoothstep(0.95, 1.0, p));
                double freq = 420.0 + p * p * 6400.0;
                double fNorm = Math.Min(0.44, 2.0 * Math.Sin(Math.PI * freq / SR));
                double n = RandSigned();
                lp += fNorm * bp; bp += fNorm * (n - lp - 0.40 * bp);

                // Rising sub-gravity suction tone (55Hz -> 146Hz D3)
                subPh += (55.0 + p * p * 91.8) / SR;
                double subSuck = Math.Sin(TWO_PI * subPh) * env * 0.35;

                double s = (bp * env * 0.85 + subSuck) * amp;
                AddSample(i, s * 0.74, s * 0.72, 0.50, 0.0);
            }
        }

        // =====================================================================
        // 10. HARP, METEOR BREEZE, KATANA SHING & UFOTABLE DUAL CROSS-SLASH FOLEY
        // =====================================================================
        private static void AddHarpPluck(double startSec, double midi, double amp, double pan, bool obeyGate)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            double f0 = MidiToHz(midi);
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 2.8) * SR));
            double gL, gR; PanGains(pan, out gL, out gR);

            for (int i = s0; i < s1; i++)
            {
                double t = i / (double)SR;
                double gate = obeyGate ? GetOrchestraGate(t) : 1.0;
                if (gate <= 0.0001) continue;
                double lt = (i - s0) / (double)SR;
                double att = lt < 0.003 ? (lt / 0.003) : 1.0;
                double sig = (Math.Sin(TWO_PI * f0 * lt) * Math.Exp(-lt / 1.45)
                           +  Math.Sin(TWO_PI * f0 * 2.0 * lt) * 0.30 * Math.Exp(-lt / 0.65)
                           +  Math.Sin(TWO_PI * f0 * 3.0 * lt) * 0.10 * Math.Exp(-lt / 0.35)) * att * amp * gate * 0.62;
                AddSample(i, sig * gL, sig * gR, 0.82, 0.35);
            }
        }

        private static void AddSilkyMeteorBreeze(double startSec, double durSec, double panStart, double panEnd, double amp)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + durSec) * SR));
            double bp = 0, lp = 0;
            for (int i = s0; i < s1; i++)
            {
                double p = (i - s0) / (double)(s1 - s0);
                double env = Math.Sin(p * Math.PI); env *= env;
                double gL, gR; PanGains(panStart + (panEnd - panStart) * p, out gL, out gR);
                double freq = 2100.0 * Math.Pow(0.40, p) + 460.0;
                double fNorm = Math.Min(0.42, 2.0 * Math.Sin(Math.PI * freq / SR));
                double n = RandSigned();
                lp += fNorm * bp; bp += fNorm * (n - lp - 0.65 * bp);
                double sig = bp * env * amp;
                AddSample(i, sig * gL, sig * gR, 0.65, 0.25);
            }
        }

        private static void AddKatanaShing(double shingTime, double amp)
        {
            int g0 = (int)(shingTime * SR);
            int g1 = Math.Min(TOTAL_SAMPLES, (int)((shingTime + 0.90) * SR));
            double[] freqs = new double[] { 2349.3, 3520.0, 4698.6, 6271.9, 8372.0 };
            double[] amps  = new double[] { 0.45,   0.38,   0.30,   0.20,   0.12   };
            for (int i = g0; i < g1; i++)
            {
                double lt = (i - g0) / (double)SR;
                double att = lt < 0.002 ? (lt / 0.002) : 1.0;
                double sig = 0;
                for (int k = 0; k < freqs.Length; k++)
                    sig += Math.Sin(TWO_PI * freqs[k] * lt) * amps[k] * Math.Exp(-lt / (0.30 / (1.0 + k * 0.28)));
                sig *= att * amp;
                AddSample(i, sig * 0.72, sig * 0.76, 0.42, 0.25);
            }
        }

        private static void AddAnimeSwordSlash(double startSec, double pitchMul, double panStart, double panEnd, double amp, bool withCrystalShatter)
        {
            int s0 = Math.Max(0, (int)(startSec * SR));
            int s1 = Math.Min(TOTAL_SAMPLES, (int)((startSec + 0.72) * SR));
            double bp = 0, lp = 0, subPh = 0;

            for (int i = s0; i < s1; i++)
            {
                double lt = (i - s0) / (double)SR;
                double p = Clamp01(lt / 0.72);
                double gL, gR; PanGains(panStart + (panEnd - panStart) * Smoothstep(0.0, 0.42, p), out gL, out gR);

                // Ferocious blade plasma air cleave
                double sweepHz = (7800.0 * Math.Exp(-lt * 11.0) + 300.0) * pitchMul;
                double fNorm = Math.Min(0.45, 2.0 * Math.Sin(Math.PI * Math.Min(16000.0, sweepHz) / SR));
                double n = RandSigned();
                lp += fNorm * bp; bp += fNorm * (n - lp - 0.36 * bp);
                double airEnv = (lt < 0.004 ? lt / 0.004 : Math.Exp(-(lt - 0.004) * 7.5));

                // Razor harmonic steel sing
                double ringEnv = (lt < 0.002 ? lt / 0.002 : Math.Exp(-lt * 5.6));
                double ring = (Math.Sin(TWO_PI * 2349.3 * pitchMul * lt) * 0.45
                            +  Math.Sin(TWO_PI * 3520.0 * pitchMul * lt) * 0.35
                            +  Math.Sin(TWO_PI * 5274.0 * pitchMul * lt) * 0.22) * ringEnv;

                // Gravity time-warp sub-drop implosion (140Hz -> 34Hz!)
                double subHz = 140.0 * Math.Exp(-lt * 12.0) + 34.0;
                subPh += subHz / SR;
                double thump = Math.Sin(TWO_PI * subPh) * Math.Exp(-lt * 8.2) * 0.95;

                // Optional Gemini crystalline lock-in sparkle on 2nd horizontal slash
                double crystal = 0.0;
                if (withCrystalShatter && lt > 0.06 && lt < 0.45)
                {
                    double ct = lt - 0.06;
                    crystal = (Math.Sin(TWO_PI * 4698.6 * ct) * 0.22 + Math.Sin(TWO_PI * 7040.0 * ct) * 0.16) * Math.Exp(-ct * 12.0);
                }

                double sig = Math.Tanh((bp * airEnv * 1.28 + ring * 0.34 + thump * 0.85 + crystal) * 1.22) * amp;
                AddSample(i, sig * gL, sig * gR, 0.48, 0.22);
            }
        }

        // =====================================================================
        // 11. 8-CHANNEL HADAMARD FDN CONCERT-HALL REVERB + WIDE CINEMA MASTERING
        // =====================================================================
        private static void ApplyEffectsAndMaster(out double[] outL, out double[] outR)
        {
            outL = new double[TOTAL_SAMPLES];
            outR = new double[TOTAL_SAMPLES];

            int delLenL = (int)(0.300 * SR);
            int delLenR = (int)(0.450 * SR);
            double[] dBufL = new double[delLenL];
            double[] dBufR = new double[delLenR];
            int dpL = 0, dpR = 0;
            double dLpL = 0, dLpR = 0;

            int[] fdnLens = new int[] { 1559, 1789, 2027, 2293, 2557, 2851, 3163, 3517 };
            double[][] fdnBufs = new double[8][];
            int[] fdnIdx = new int[8];
            double[] fdnLp = new double[8];
            for (int c = 0; c < 8; c++) fdnBufs[c] = new double[fdnLens[c]];

            double rtFeedback = 0.870; // Deep rich symphony hall
            double dampAlpha = 0.26;   // Warm golden acoustic absorption (smooths high end!)

            int preLen = (int)(0.036 * SR);
            double[] preL = new double[preLen];
            double[] preR = new double[preLen];
            int prePos = 0;

            double dcX_L = 0, dcY_L = 0, dcX_R = 0, dcY_R = 0;
            double[] x = new double[8];
            double[] m = new double[8];

            for (int i = 0; i < TOTAL_SAMPLES; i++)
            {
                double t = i / (double)SR;

                double dlOut = dBufL[dpL];
                double drOut = dBufR[dpR];
                dLpL += 0.25 * (dlOut - dLpL);
                dLpR += 0.25 * (drOut - dLpR);
                dBufL[dpL] = _delSendL[i] + dLpR * 0.32;
                dBufR[dpR] = _delSendR[i] + dLpL * 0.32;
                if (++dpL >= delLenL) dpL = 0;
                if (++dpR >= delLenR) dpR = 0;

                double inRevL = preL[prePos];
                double inRevR = preR[prePos];
                preL[prePos] = _revSendL[i] + dLpL * 0.20;
                preR[prePos] = _revSendR[i] + dLpR * 0.20;
                if (++prePos >= preLen) prePos = 0;

                for (int c = 0; c < 8; c++)
                {
                    double raw = fdnBufs[c][fdnIdx[c]];
                    fdnLp[c] += dampAlpha * (raw - fdnLp[c]);
                    x[c] = fdnLp[c];
                }

                double a0 = x[0] + x[1], a1 = x[0] - x[1];
                double a2 = x[2] + x[3], a3 = x[2] - x[3];
                double a4 = x[4] + x[5], a5 = x[4] - x[5];
                double a6 = x[6] + x[7], a7 = x[6] - x[7];

                double b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3;
                double b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7;

                double norm = 0.35355339 * rtFeedback;
                m[0] = (b0 + b4) * norm; m[1] = (b1 + b5) * norm;
                m[2] = (b2 + b6) * norm; m[3] = (b3 + b7) * norm;
                m[4] = (b0 - b4) * norm; m[5] = (b1 - b5) * norm;
                m[6] = (b2 - b6) * norm; m[7] = (b3 - b7) * norm;

                for (int c = 0; c < 8; c++)
                {
                    double inj = (c % 2 == 0) ? inRevL * 0.36 : inRevR * 0.36;
                    fdnBufs[c][fdnIdx[c]] = m[c] + inj;
                    if (++fdnIdx[c] >= fdnLens[c]) fdnIdx[c] = 0;
                }

                double revOutL = (x[0] + x[2] - x[4] + x[6]) * 0.32;
                double revOutR = (x[1] - x[3] + x[5] + x[7]) * 0.32;

                // BREATH-STOPPING 96% VACUUM SILENCE CUT (5.17s -> 5.378s) so silence hits like an IMAX cut!
                double vacDuck = 1.0;
                if (t >= 5.17 && t < 5.378)
                {
                    double inCut = Smoothstep(5.17, 5.215, t);
                    double outCut = Smoothstep(5.370, 5.378, t);
                    vacDuck = 1.0 - 0.96 * inCut * (1.0 - outCut);
                }

                double mixL = (_dryL[i] + dLpL * 0.26 + revOutL * 0.58) * vacDuck;
                double mixR = (_dryR[i] + dLpR * 0.26 + revOutR * 0.58) * vacDuck;

                double yL = mixL - dcX_L + 0.9968 * dcY_L; dcX_L = mixL; dcY_L = yL;
                double yR = mixR - dcX_R + 0.9968 * dcY_R; dcX_R = mixR; dcY_R = yR;

                double masterEnv = Smoothstep(0.0, 0.10, t) * (1.0 - Smoothstep(14.70, 15.55, t));
                outL[i] = yL * masterEnv;
                outR[i] = yR * masterEnv;
            }

            // Wide dynamic cinema mastering: preserves pp Act I vs fff Act III dramatic gulf!
            double peak = 0.0001;
            for (int i = 0; i < TOTAL_SAMPLES; i++)
            {
                double a = Math.Max(Math.Abs(outL[i]), Math.Abs(outR[i]));
                if (a > peak) peak = a;
            }

            double drive = 1.32 / peak;
            double normPeak = 0.0001;
            for (int i = 0; i < TOTAL_SAMPLES; i++)
            {
                outL[i] = Math.Tanh(outL[i] * drive);
                outR[i] = Math.Tanh(outR[i] * drive);
                double a = Math.Max(Math.Abs(outL[i]), Math.Abs(outR[i]));
                if (a > normPeak) normPeak = a;
            }

            double finalGain = 0.92 / normPeak;
            for (int i = 0; i < TOTAL_SAMPLES; i++)
            {
                outL[i] *= finalGain;
                outR[i] *= finalGain;
            }
        }

        private static void WriteWav16(string path, double[] l, double[] r)
        {
            string fullPath = Path.GetFullPath(path);
            string dir = Path.GetDirectoryName(fullPath);
            if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
            int numSamples = l.Length;
            int dataBytes = numSamples * 4;
            using (FileStream fs = new FileStream(fullPath, FileMode.Create, FileAccess.Write))
            using (BinaryWriter bw = new BinaryWriter(fs))
            {
                bw.Write(new char[] { 'R', 'I', 'F', 'F' });
                bw.Write(36 + dataBytes);
                bw.Write(new char[] { 'W', 'A', 'V', 'E' });
                bw.Write(new char[] { 'f', 'm', 't', ' ' });
                bw.Write(16);
                bw.Write((short)1);
                bw.Write((short)2);
                bw.Write(SR);
                bw.Write(SR * 4);
                bw.Write((short)4);
                bw.Write((short)16);
                bw.Write(new char[] { 'd', 'a', 't', 'a' });
                bw.Write(dataBytes);

                for (int i = 0; i < numSamples; i++)
                {
                    double d = (RandSigned() + RandSigned()) * (0.5 / 32768.0);
                    short sL = (short)Math.Max(-32767, Math.Min(32767, (int)Math.Round((l[i] + d) * 32767.0)));
                    short sR = (short)Math.Max(-32767, Math.Min(32767, (int)Math.Round((r[i] + d) * 32767.0)));
                    bw.Write(sL);
                    bw.Write(sR);
                }
            }
        }

        // =====================================================================
        // 4-ACT EPIC DESTINY SCORE (D Minor -> Picardy Third D Major 9 Dawn!)
        // Memorable Cyclic Destiny Leitmotif: D — A — Bb — A — G — F — E — F
        // =====================================================================
        private static void ComposeDestinyScore()
        {
            // =================================================================
            // ACT I (0.00s -> 3.50s): SOLITUDE OF THE VOID & AWAKENING OF FATE
            // Intimate, spine-tingling pp -> mp opening: dark cello + fate bell + weighty grand piano!
            // =================================================================
            // Deep cosmic sub-gravity heartbeat + dark velvet cello pedal D2/D3 (intimate pp for huge dynamic arc!)
            AddCinemaSubPedal(0.02, 2.00, 38, 0.19, 0.55, 0.85, true); // D2
            AddLushStringPadNote(0.05, 1.98, 50, 0.13, 0.75, 0.80, 0.84, true); // D3 dark velvet celli
            AddFateBell(0.06, 50, 0.26, -0.24); // Distant Cathedral Fate Bell D3 tolling ONCE!

            // Weighty, poignant solitary CONCERT GRAND PIANO (warm mid-register + deep D2 bass toll!)
            // Introducing the tragic-noble DESTINY MOTIF: D4 -> A4 -> Bb4 -> A4 -> F4!
            AddGrandPiano(0.24, 38, 0.27, 3.2, -0.18, 0.22, 0.84, 0.12, true); // Deep D2 bass resonance!
            AddGrandPiano(0.26, 62, 0.26, 2.4, -0.12, 0.32, 0.86, 0.36, true); // D4
            AddGrandPiano(0.80, 69, 0.26, 2.2,  0.14, 0.36, 0.86, 0.38, true); // A4 (aching noble 5th!)
            AddGrandPiano(1.30, 70, 0.28, 2.1, -0.08, 0.38, 0.88, 0.40, true); // Bb4 (tragic minor b6!)
            AddGrandPiano(1.68, 69, 0.24, 1.9,  0.16, 0.34, 0.88, 0.38, true); // A4
            AddGrandPiano(2.02, 65, 0.29, 2.5,  0.00, 0.38, 0.88, 0.42, true); // F4 (lands on Earth's sunrise!)
            AddGrandPiano(2.02, 34, 0.29, 3.0, -0.15, 0.20, 0.82, 0.10, true); // Deep Bb1 bass gravity!

            AddSilkyMeteorBreeze(0.55, 1.25, -0.68, 0.25, 0.13);

            // 2.02s: EARTH RISES — Warm Solemn French Horn & Dark Celli swell (BbMaj7 -> Csus -> Dm)
            AddCinemaSubPedal(2.02, 1.48, 34, 0.30, 0.45, 0.45, true); // Bb1
            AddLushStringPadNote(2.02, 1.48, 46, 0.22, 0.55, 0.40, 0.72, true); // Bb2
            AddLushStringPadNote(2.05, 1.45, 53, 0.20, 0.60, 0.40, 0.68, true); // F3
            // Noble distant solo French Horn sighing F3 -> E3 -> D3
            AddCinemaBrass(2.08, 0.65, 53, 0.26, 0.30, 0.35, 0.38, -0.25, true); // F3
            AddCinemaBrass(2.70, 0.42, 52, 0.24, 0.18, 0.30, 0.42, -0.18, true); // E3
            AddCinemaBrass(3.08, 0.42, 50, 0.28, 0.16, 0.30, 0.48, -0.10, true); // D3
            AddAiryEpicChoir(2.15, 1.35, 62, 0.22, 0.65, 0.40, 0.18, true);      // Hushed "OOOH" D4 choir!
            AddSilkyMeteorBreeze(2.05, 1.15, 0.72, -0.12, 0.13);

            // =================================================================
            // ACT II (3.50s -> 5.20s): HAKIMI'S DESCENT & RELENTLESS CRESCENDO OF FATE!
            // Sudden sharp textural ignition: Starlight Harp + Biting 16th-Note Celli Spiccato +
            // Zimmer Clockwork Percussion + Accelerating Taiko/War-Toms climbing straight into A7(C#)!
            // =================================================================
            // Mystical D-Minor 9 Starlight Harp Cascade as Hakimi materializes (3.50s -> 4.18s)
            double[] hakimiHarp = new double[] { 62, 65, 69, 70, 74, 77, 81, 86 };
            for (int k = 0; k < hakimiHarp.Length; k++)
                AddHarpPluck(3.50 + k * 0.068, hakimiHarp[k], 0.17 + k * 0.010, -0.70 + k * 0.20, true);

            // AGGRESSIVE 16TH-NOTE CELLI/VIOLA SPICCATO OSTINATO + ZIMMER CLOCKWORK TICKS!
            // Harmonic progression: Dm (3.50) -> Bb (4.10) -> A7(C# harmonic minor edge!) (4.55 -> 5.18)!
            double[] ostMidis = new double[] {
                50, 57, 62, 57,  50, 57, 65, 62,   // Dm tense pulse!
                46, 53, 58, 53,  46, 53, 62, 58,   // Bb tragic climb!
                45, 52, 57, 61,  52, 57, 61, 64    // A7 (C# leading tone!) surging to peak!
            };
            for (int k = 0; k < ostMidis.Length; k++)
            {
                double tHit = 3.50 + k * 0.072;
                if (tHit > 5.15) break;
                double cresc = 0.26 + (k / (double)ostMidis.Length) * 0.44;
                AddSpiccatoBowHit(tHit, ostMidis[k], cresc, (k % 2 == 0) ? -0.42 : 0.42, true);
                if (k % 2 == 0)
                    AddClockworkPulse(tHit, 0.20 + (k / (double)ostMidis.Length) * 0.34, (k % 4 == 0) ? -0.30 : 0.30, k >= 16);
            }

            // Rising Sub-Bass, Roaring French Horns & Soaring Cathedral Choir into A7 Peak!
            AddCinemaSubPedal(3.50, 1.02, 38, 0.36, 0.25, 0.20, true); // D2
            AddCinemaSubPedal(4.50, 0.68, 33, 0.48, 0.16, 0.10, true); // A1 dominant cliff!
            AddCinemaBrass(3.55, 0.95, 50, 0.32, 0.30, 0.20, 0.58, 0.0, true);  // D3 horn growl
            AddCinemaBrass(4.45, 0.74, 45, 0.52, 0.24, 0.08, 0.92, -0.25, true); // A2 roaring crescendo!
            AddCinemaBrass(4.50, 0.69, 57, 0.40, 0.22, 0.08, 0.88,  0.25, true); // A3 blazing octave!
            AddAiryEpicChoir(3.60, 0.92, 65, 0.28, 0.38, 0.20, 0.45, true); // F4
            AddAiryEpicChoir(4.45, 0.73, 69, 0.44, 0.22, 0.08, 0.85, true); // A4 soaring choir!
            AddAiryEpicChoir(4.50, 0.68, 73, 0.36, 0.22, 0.08, 0.95, true); // C#5 harmonic minor edge!

            // ACCELERATING TAIKO & WAR-TOM CRESCENDO ROLL (3.52s -> 5.10s)!
            AddEpicTaikoBoom(3.52, 0.50, 50.0, 0.0);
            AddWarTomHit(4.06, 0.38, 96.0, -0.35);
            AddWarTomHit(4.32, 0.42, 106.0, 0.35);
            AddWarTomHit(4.54, 0.48, 118.0, -0.26);
            AddWarTomHit(4.72, 0.56, 128.0,  0.26);
            AddWarTomHit(4.86, 0.64, 140.0, -0.18);
            AddWarTomHit(4.98, 0.72, 152.0,  0.18);
            AddEpicTaikoBoom(5.08, 0.82, 56.0, 0.0);

            // Reverse Suction Riser & Iconic Blade-Charge "SHING!" (4.92s)
            AddReverseSuctionRiser(4.15, 5.19, 0.48);
            AddKatanaShing(4.92, 0.40);

            // ---> 5.20s -> 5.38s: 180ms BREATH-STOPPING 94%-DUCKED VACUUM SILENCE! <---

            // =================================================================
            // THE CLEAVE (5.38s -> 5.98s): UFOTABLE DUAL CROSS-SLASH SHATTERING FATE!
            // =================================================================
            AddAnimeSwordSlash(5.38, 0.92, -0.25, 0.14, 1.04, false); // Vertical cleave!
            AddEpicTaikoBoom(5.39, 0.72, 46.0, -0.18);
            AddAnimeSwordSlash(5.76, 1.16, -0.84, 0.84, 1.08, true);  // Horizontal cleave + crystal shatter!
            AddWarTomHit(5.77, 0.64, 114.0, 0.28);

            // =================================================================
            // ACT III (5.98s -> 13.48s): FULL-THROTTLE TWO-STAGE EPIC DESTINY CLIMAX!!
            // Stage III-A (5.98-8.86): Thunderous Awakening (Dm -> BbMaj7)
            // Stage III-B (8.86-11.74): ANTIGRAVITY Octave Ascent & Choir Peak (Fadd9 -> C -> A7)
            // Stage III-C (11.74-13.48): Grand Convergence & 4-Node Resonance (BbMaj7 -> C6/9)
            // =================================================================
            // 5.98s: EARTH-SHATTERING DROP + ANVIL/CYMBAL CRASH + GEMINI DIAMOND WATERFALL!
            AddEpicTaikoBoom(5.98, 1.24, 40.0, 0.0);
            AddSilkyCymbalCrash(5.98, 0.86, true);
            double[] geminiDrop = new double[] { 74, 77, 81, 86, 88, 93, 98 };
            for (int k = 0; k < geminiDrop.Length; k++)
                AddHarpPluck(5.98 + k * 0.034, geminiDrop[k], 0.18, (k % 2 == 0 ? -0.50 : 0.50), false);

            // --- BAR 1 (5.98s -> 7.42s): D MINOR (ROARING LOW-BRASS BRAAAM + LUSH STRINGS + CHOIR!) ---
            AddCinemaSubPedal(5.98, 1.44, 26, 0.56, 0.05, 0.35, false); // D1 seismic chest sub!
            AddCinemaBrass(5.98, 1.40, 38, 0.64, 0.07, 0.34, 0.96, -0.38, false); // D2 BRAAAM!
            AddCinemaBrass(5.98, 1.40, 45, 0.52, 0.07, 0.34, 0.92,  0.38, false); // A2 power fifth!
            AddLushStringPadNote(5.98, 1.42, 50, 0.38, 0.12, 0.40, 0.45, false);  // D3 lush strings
            AddLushStringPadNote(5.98, 1.42, 57, 0.36, 0.12, 0.40, 0.40, false);  // A3
            AddLushStringPadNote(5.98, 1.42, 65, 0.34, 0.14, 0.42, 0.35, false);  // F4
            AddAiryEpicChoir(5.98, 1.40, 62, 0.38, 0.14, 0.45, 0.90, false);      // D4 tenor/alto "AAAH!"
            AddAiryEpicChoir(5.98, 1.40, 69, 0.34, 0.16, 0.45, 0.95, false);      // A4 soprano!

            // --- BAR 2 (7.42s -> 8.86s): Bb MAJ7 (VAST HEART-ACHING DUAL-RING SWEEP!) ---
            AddSilkyCymbalCrash(7.42, 0.54, false);
            AddCinemaSubPedal(7.42, 1.44, 34, 0.52, 0.08, 0.35, false); // Bb1
            AddCinemaBrass(7.42, 1.40, 34, 0.56, 0.09, 0.34, 0.88, -0.38, false); // Bb1 warm horn roar!
            AddCinemaBrass(7.42, 1.40, 46, 0.48, 0.09, 0.34, 0.84,  0.38, false); // Bb2
            AddLushStringPadNote(7.42, 1.42, 53, 0.36, 0.14, 0.42, 0.42, false);  // F3
            AddLushStringPadNote(7.42, 1.42, 62, 0.36, 0.14, 0.42, 0.36, false);  // D4
            AddAiryEpicChoir(7.42, 1.40, 58, 0.36, 0.14, 0.45, 0.90, false);      // Bb3
            AddAiryEpicChoir(7.42, 1.40, 69, 0.36, 0.16, 0.45, 0.96, false);      // A4 (Maj7 ache!)

            // --- BAR 3 (8.86s -> 10.30s): F ADD9 — STAGE III-B HEROIC LIFT AS "ANTIGRAVITY" BLAZES!! ---
            AddSilkyCymbalCrash(8.86, 0.78, true);
            AddCinemaSubPedal(8.86, 1.44, 29, 0.62, 0.08, 0.35, false); // F1
            AddCinemaBrass(8.86, 1.40, 41, 0.68, 0.08, 0.34, 0.96, -0.40, false); // F2 blazing dawn!
            AddCinemaBrass(8.86, 1.40, 48, 0.56, 0.08, 0.34, 0.92,  0.40, false); // C3
            AddLushStringPadNote(8.86, 1.42, 57, 0.46, 0.12, 0.42, 0.32, false);  // A3
            AddLushStringPadNote(8.86, 1.42, 65, 0.44, 0.12, 0.42, 0.26, false);  // F4
            AddAiryEpicChoir(8.86, 1.40, 60, 0.46, 0.12, 0.45, 0.96, false);      // C4
            AddAiryEpicChoir(8.86, 1.40, 69, 0.48, 0.14, 0.45, 0.98, false);      // A4
            AddAiryEpicChoir(8.86, 1.40, 77, 0.46, 0.14, 0.48, 1.00, false);      // F5 SKY-SOARING SOPRANO!!
            AddSilkyMeteorBreeze(9.05, 1.30, -0.78, -0.15, 0.15);

            // --- BAR 4 (10.30s -> 11.74s): C ADD9 -> A7 (TRAGIC HEROIC EMOTIONAL SUMMIT!) ---
            AddCinemaSubPedal(10.30, 0.72, 36, 0.58, 0.08, 0.25, false); // C2
            AddCinemaBrass(10.30, 0.70, 36, 0.62, 0.08, 0.25, 0.92, -0.35, false);
            AddCinemaBrass(10.30, 0.70, 48, 0.52, 0.08, 0.25, 0.88,  0.35, false);
            AddLushStringPadNote(10.30, 0.72, 64, 0.44, 0.10, 0.30, 0.30, false); // E4
            AddAiryEpicChoir(10.30, 0.72, 67, 0.46, 0.10, 0.32, 0.96, false);     // G4
            AddAiryEpicChoir(10.30, 0.72, 76, 0.44, 0.12, 0.32, 1.00, false);     // E5

            AddCinemaSubPedal(11.02, 0.72, 33, 0.62, 0.07, 0.25, false); // A1 harmonic-minor surge!
            AddCinemaBrass(11.02, 0.70, 45, 0.70, 0.07, 0.25, 0.98, 0.0, false);  // A2 blistering horn peak!
            AddLushStringPadNote(11.02, 0.72, 61, 0.46, 0.08, 0.30, 0.26, false); // C#4
            AddAiryEpicChoir(11.02, 0.72, 69, 0.48, 0.10, 0.32, 0.98, false);     // A4
            AddAiryEpicChoir(11.02, 0.72, 73, 0.48, 0.10, 0.32, 1.00, false);     // C#5 fate tension peak!

            // --- BAR 5 (11.74s -> 13.48s): STAGE III-C GRAND CONVERGENCE (BbMaj7 -> C6/9 -> DAWN!) ---
            AddSilkyCymbalCrash(11.74, 0.58, false);
            AddCinemaSubPedal(11.74, 0.88, 34, 0.48, 0.08, 0.32, false); // Bb1
            AddCinemaBrass(11.74, 0.86, 46, 0.48, 0.10, 0.32, 0.80, -0.35, false);
            AddLushStringPadNote(11.74, 0.86, 65, 0.38, 0.12, 0.36, 0.36, false); // F4
            AddAiryEpicChoir(11.74, 0.86, 74, 0.40, 0.12, 0.38, 0.95, false);     // D5

            AddCinemaSubPedal(12.60, 0.88, 36, 0.50, 0.08, 0.28, false); // C2 final glorious climb!
            AddCinemaBrass(12.60, 0.86, 48, 0.54, 0.10, 0.28, 0.88,  0.35, false);
            AddLushStringPadNote(12.60, 0.86, 67, 0.40, 0.10, 0.32, 0.32, false); // G4
            AddAiryEpicChoir(12.60, 0.86, 76, 0.42, 0.10, 0.32, 0.98, false);     // E5 soaring into F#5!
            AddSilkyMeteorBreeze(11.85, 1.25, 0.80, 0.15, 0.14);

            // DRIVING EPIC CINEMA WAR DRUMS + CLOCKWORK ANVIL GROOVE THROUGHOUT ACT III (5.98s -> 13.48s)!
            double[] barStarts = new double[] { 5.98, 7.42, 8.86, 10.30, 11.74 };
            for (int b = 0; b < barStarts.Length; b++)
            {
                double bs = barStarts[b];
                double barDyn = (b == 2 || b == 3) ? 1.06 : (b == 4 ? 0.92 : 1.0);
                if (b > 0) AddEpicTaikoBoom(bs, 0.96 * barDyn, 42.0, 0.0);

                // Iconic driving Two Steps From Hell / Sawano rhythm ("DUM! - ta-ta DUM! - ta-ta-DUM!")
                AddClockworkPulse(bs + 0.18, 0.32 * barDyn, -0.35, false);
                AddWarTomHit(bs + 0.36, 0.48 * barDyn, 108.0, -0.40);
                AddWarTomHit(bs + 0.54, 0.44 * barDyn, 124.0,  0.40);
                AddEpicTaikoBoom(bs + 0.72, 0.82 * barDyn, 46.0, 0.14);
                AddClockworkPulse(bs + 0.72, 0.46 * barDyn,  0.00, true); // Crisp metallic anvil backbeat!
                AddClockworkPulse(bs + 0.90, 0.32 * barDyn,  0.35, false);
                AddWarTomHit(bs + 1.08, 0.52 * barDyn, 102.0, -0.32);
                AddWarTomHit(bs + 1.26, 0.58 * barDyn, 120.0,  0.32);
                if (b >= 2) AddWarTomHit(bs + 1.35, 0.56 * barDyn, 138.0, -0.18);
            }
            // Final triumphant 3-hit heroic cadence landing squarely on 13.48s PICARDY THIRD DAWN!
            AddEpicTaikoBoom(13.06, 0.76, 48.0, -0.25);
            AddWarTomHit(13.20, 0.66, 120.0,  0.25);
            AddWarTomHit(13.34, 0.74, 142.0,  0.00);

            // UNDERLYING DRIVING CELLO SPICCATO OSTINATO (5.98s -> 11.72s)
            double[] climaxRoots  = new double[] { 50, 46, 53, 48 };
            double[] climaxFifths = new double[] { 57, 53, 60, 55 };
            for (int b = 0; b < 4; b++)
            {
                double bs = barStarts[b];
                for (int s = 0; s < 8; s++)
                {
                    double note = (s % 2 == 0) ? climaxRoots[b] : climaxFifths[b];
                    if (b == 3 && s >= 4) note = (s % 2 == 0) ? 45 : 52; // A dominant lift!
                    AddSpiccatoBowHit(bs + s * 0.18, note, 0.36, (s % 2 == 0) ? -0.48 : 0.48, false);
                }
            }

            // =================================================================
            // UNFORGETTABLE SOARING HEROIC DESTINY MELODY (Violins + Horns + Piano Octaves!)
            // Echoes Act I's lonely "D - A - Bb - A - F" motif, now transformed into a BREATHING heroic anthem:
            //   Bar 1 (Dm):    D5 -> A5 -> Bb5 -> A5
            //   Bar 2 (BbMaj7): G5 -> F5 -> E5 -> F5 -> A5 (aching leap!)
            //   Bar 3 (Fadd9): C6 -> A5 -> G5 -> F5 (ANTIGRAVITY glorious high soar!)
            //   Bar 4 (C->A7): G5 -> A5 -> Bb5 -> C#6 (heart-wrenching peak!)
            //   Bar 5 (Bb->C): D6 -> E6 -> F#6 (TRANSCENDENT PICARDY THIRD RESOLUTION AT 13.48s!!)
            // =================================================================
            double[] melT = new double[] {
                6.00, 6.36, 6.90, 7.16,
                7.42, 7.96, 8.32, 8.58,
                8.86, 9.58, 9.94, 10.12,
                10.30, 10.66, 11.02, 11.38,
                11.74, 12.60, 13.48
            };
            double[] melM = new double[] {
                74, 81, 82, 81,      // D5  A5  Bb5 A5   (Cyclic Destiny Motif!)
                79, 77, 76, 77,      // G5  F5  E5  F5   (Aching emotional fall & lift)
                84, 81, 79, 77,      // C6  A5  G5  F5   (ANTIGRAVITY sky-splitting fanfare!)
                79, 81, 82, 85,      // G5  A5  Bb5 C#6  (Harmonic-minor tragic summit!)
                86, 88, 90           // D6  E6  F#6!!    (Glorious ascent into Picardy Third Dawn!)
            };
            double[] melD = new double[] {
                0.34, 0.50, 0.24, 0.24,
                0.50, 0.34, 0.24, 0.26,
                0.68, 0.34, 0.16, 0.16,
                0.34, 0.34, 0.34, 0.34,
                0.82, 0.84, 1.75
            };
            double[] melV = new double[] {
                0.86, 0.98, 0.92, 0.84,
                0.90, 0.86, 0.82, 0.88,
                1.18, 1.06, 0.96, 0.96,
                1.02, 1.08, 1.12, 1.20,
                1.12, 1.18, 1.22
            };

            AddHeroicOrchestraMelody(melT, melM, melD, melV, 0.72, true, false);

            // Heroic Grand Piano Octaves doubling key structural notes for sparkling articulation!
            for (int n = 0; n < melT.Length; n++)
            {
                double pVel = 0.26 * melV[n];
                AddGrandPiano(melT[n], melM[n],      pVel,        1.75,  0.10, 0.72, 0.78, 0.30, false);
                AddGrandPiano(melT[n], melM[n] - 12, pVel * 0.82, 1.90, -0.10, 0.40, 0.72, 0.18, false);
            }

            // MILLISECOND-EXACT 4-NODE HUD LOCK-IN TELEMETRY CHIMES (Sparkling crystalline harmonic bells!)
            AddHarpPluck(11.20, 85, 0.20, -0.40, false); // NETWORK ONLINE (C#6)
            AddHarpPluck(11.95, 86, 0.20, -0.14, false); // BRIDGE LINKED (D6)
            // GEMINI AGENT ACTIVE (12.70s): Luminous prismatic triad!
            AddHarpPluck(12.70, 88, 0.22,  0.10, false); // E6
            AddHarpPluck(12.73, 91, 0.18,  0.18, false); // G6
            AddHarpPluck(12.76, 93, 0.16,  0.26, false); // A6
            AddHarpPluck(13.40, 93, 0.20,  0.38, false); // SYSTEM ONLINE (A6)

            // =================================================================
            // ACT IV (13.48s -> 15.55s): TRANSCENDENT PICARDY THIRD — D MAJOR 9 DAWN!!
            // All war drums drop away -> darkness shattered into pure sacred starlight!
            // =================================================================
            AddEpicTaikoBoom(13.48, 1.04, 38.0, 0.0); // Final colossal deep resolution bloom!
            AddSilkyCymbalCrash(13.48, 0.68, false);
            AddFateBell(13.48, 62, 0.34, 0.0); // Sacred high Cathedral Bell D4 ringing destiny fulfilled!

            // BLAZING HEAVENLY D MAJOR 9 (D - A - D - F# - A - C# - E — Pure Goosebumps!)
            AddCinemaSubPedal(13.48, 1.45, 26, 0.48, 0.06, 0.85, false); // D1
            AddCinemaBrass(13.48, 1.25, 45, 0.44, 0.09, 0.78, 0.72, -0.32, false); // A2 noble golden horn!
            AddCinemaBrass(13.48, 1.25, 54, 0.38, 0.11, 0.78, 0.66,  0.32, false); // F#3 PICARDY THIRD GLORY!
            AddLushStringPadNote(13.48, 1.35, 50, 0.40, 0.10, 0.85, 0.46, false);  // D3 warm velvet strings
            AddLushStringPadNote(13.48, 1.35, 57, 0.38, 0.10, 0.85, 0.42, false);  // A3
            AddLushStringPadNote(13.48, 1.35, 66, 0.42, 0.12, 0.85, 0.36, false);  // F#4!
            AddAiryEpicChoir(13.48, 1.30, 62, 0.38, 0.12, 0.85, 0.90, false);      // D4
            AddAiryEpicChoir(13.48, 1.30, 66, 0.42, 0.12, 0.85, 0.95, false);      // F#4 ANGELIC MAJOR THIRD!!
            AddAiryEpicChoir(13.48, 1.30, 69, 0.38, 0.14, 0.85, 0.96, false);      // A4
            AddAiryEpicChoir(13.48, 1.30, 76, 0.34, 0.16, 0.88, 0.98, false);      // E5 luminous 9th aura!

            // Radiant crystalline Dmaj9 harp & grand piano final cascade dissolving into space
            AddGrandPiano(13.50, 50, 0.28, 2.2, -0.25, 0.40, 0.86, 0.30, false); // D3
            AddHarpPluck(13.52, 62, 0.22, -0.45, false); // D4
            AddHarpPluck(13.56, 69, 0.22,  0.42, false); // A4
            AddHarpPluck(13.60, 74, 0.22, -0.28, false); // D5
            AddHarpPluck(13.64, 78, 0.25,  0.24, false); // F#5!
            AddHarpPluck(13.68, 81, 0.22, -0.10, false); // A5
            AddHarpPluck(13.72, 85, 0.20,  0.14, false); // C#6
            AddHarpPluck(13.76, 88, 0.20,  0.00, false); // E6 shimmering Dmaj9 halo!
        }

        private static void Main(string[] args)
        {
            string outPath = args.Length > 0 ? args[0] : "soundtrack_v2.wav";
            Console.WriteLine("Composing V4 Acoustic-Physics Epic Destiny Score (D Minor -> Picardy Third Dmaj9)...");
            ComposeDestinyScore();
            Console.WriteLine("Applying 8-channel Hadamard FDN Concert-Hall Reverb & Wide Cinema Mastering...");
            double[] outL, outR;
            ApplyEffectsAndMaster(out outL, out outR);
            WriteWav16(outPath, outL, outR);
            Console.WriteLine("Mastered audio saved: " + outPath + " (" + new FileInfo(outPath).Length + " bytes)");
        }
    }
}
