// ===========================
// CONFIGURATION
// Easily customize particle behavior and music here
// ===========================

const CONFIG = {
    // Particle Animation Settings
    particles: {
        count: 120,                    // Number of particles
        maxDistance: 150,              // Max distance for line connections
        particleSpeed: 0.3,            // Speed multiplier (0.1 = slow, 1 = fast)
        particleSize: 2,               // Particle radius
        lineWidth: 0.5,                // Connection line width
        particleOpacity: 0.6,          // Particle opacity
        lineOpacity: 0.15,             // Connection line opacity
    },

    // Music Playlist (add your own tracks here)
    playlist: [
        { name: 'Track 1', file: 'music/track1.mp3' },
        { name: 'Track 2', file: 'music/track2.mp3' },
        { name: 'Track 3', file: 'music/track3.mp3' },
    ],

    // Music Settings
    music: {
        autoplay: true,                // Auto-play on load
        defaultVolume: 0.5,            // Default volume (0-1)
        loop: true,                    // Loop playlist
    }
};

// ===========================
// PARTICLE ANIMATION SYSTEM
// ===========================

class ParticleSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.animationId = null;

        this.resize();
        this.init();
        this.animate();

        // Handle window resize
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
    }

    init() {
        this.particles = [];
        for (let i = 0; i < CONFIG.particles.count; i++) {
            this.particles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                vx: (Math.random() - 0.5) * CONFIG.particles.particleSpeed,
                vy: (Math.random() - 0.5) * CONFIG.particles.particleSpeed,
                radius: CONFIG.particles.particleSize
            });
        }
    }

    drawParticle(particle) {
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = `rgba(255, 255, 255, ${CONFIG.particles.particleOpacity})`;
        this.ctx.fill();
    }

    drawLine(p1, p2, distance) {
        const opacity = (1 - distance / CONFIG.particles.maxDistance) * CONFIG.particles.lineOpacity;
        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(p2.x, p2.y);
        this.ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
        this.ctx.lineWidth = CONFIG.particles.lineWidth;
        this.ctx.stroke();
    }

    updateParticle(particle) {
        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Bounce off edges
        if (particle.x < 0 || particle.x > this.width) {
            particle.vx *= -1;
            particle.x = Math.max(0, Math.min(this.width, particle.x));
        }
        if (particle.y < 0 || particle.y > this.height) {
            particle.vy *= -1;
            particle.y = Math.max(0, Math.min(this.height, particle.y));
        }
    }

    animate() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Update and draw particles
        this.particles.forEach(particle => {
            this.updateParticle(particle);
            this.drawParticle(particle);
        });

        // Draw connections
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const dx = this.particles[i].x - this.particles[j].x;
                const dy = this.particles[i].y - this.particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < CONFIG.particles.maxDistance) {
                    this.drawLine(this.particles[i], this.particles[j], distance);
                }
            }
        }

        this.animationId = requestAnimationFrame(() => this.animate());
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
}

// ===========================
// MUSIC PLAYER SYSTEM
// ===========================

class MusicPlayer {
    constructor(audioElement) {
        this.audio = audioElement;
        this.playlist = CONFIG.playlist;
        this.currentTrackIndex = 0;
        this.isMuted = false;

        // DOM elements
        this.muteBtn = document.getElementById('muteBtn');
        this.volumeSlider = document.getElementById('volumeSlider');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.trackInfo = document.getElementById('trackInfo');

        this.init();
    }

    init() {
        // Set initial volume
        this.audio.volume = CONFIG.music.defaultVolume;
        this.volumeSlider.value = CONFIG.music.defaultVolume * 100;

        // Load first track
        this.loadTrack(0);

        // Event listeners
        this.muteBtn.addEventListener('click', () => this.toggleMute());
        this.volumeSlider.addEventListener('input', (e) => this.setVolume(e.target.value / 100));
        this.prevBtn.addEventListener('click', () => this.previousTrack());
        this.nextBtn.addEventListener('click', () => this.nextTrack());

        // Auto-play with user interaction handling
        if (CONFIG.music.autoplay) {
            this.attemptAutoplay();
        }

        // Handle track end
        this.audio.addEventListener('ended', () => {
            if (CONFIG.music.loop) {
                this.nextTrack();
            }
        });

        // Handle errors
        this.audio.addEventListener('error', (e) => {
            console.warn(`Failed to load audio: ${this.playlist[this.currentTrackIndex].file}`);
            // Try next track on error
            if (this.currentTrackIndex < this.playlist.length - 1) {
                this.nextTrack();
            }
        });
    }

    attemptAutoplay() {
        // Modern browsers require user interaction for autoplay
        // Try to play, and if it fails, wait for user interaction
        const playPromise = this.audio.play();

        if (playPromise !== undefined) {
            playPromise.catch(() => {
                console.log('Autoplay prevented. Waiting for user interaction...');
                // Enable autoplay on first user interaction
                const enableAutoplay = () => {
                    this.audio.play();
                    document.removeEventListener('click', enableAutoplay);
                    document.removeEventListener('keydown', enableAutoplay);
                };
                document.addEventListener('click', enableAutoplay);
                document.addEventListener('keydown', enableAutoplay);
            });
        }
    }

    loadTrack(index) {
        if (index >= 0 && index < this.playlist.length) {
            this.currentTrackIndex = index;
            this.audio.src = this.playlist[index].file;
            this.updateTrackInfo();

            // Play if not paused
            if (!this.audio.paused || CONFIG.music.autoplay) {
                const playPromise = this.audio.play();
                if (playPromise !== undefined) {
                    playPromise.catch(() => {
                        console.log('Playback prevented');
                    });
                }
            }
        }
    }

    updateTrackInfo() {
        this.trackInfo.textContent = this.playlist[this.currentTrackIndex].name;
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        this.audio.muted = this.isMuted;

        // Toggle icon visibility
        const soundIcon = this.muteBtn.querySelector('.icon-sound');
        const muteIcon = this.muteBtn.querySelector('.icon-mute');

        if (this.isMuted) {
            soundIcon.style.display = 'none';
            muteIcon.style.display = 'block';
        } else {
            soundIcon.style.display = 'block';
            muteIcon.style.display = 'none';
        }
    }

    setVolume(value) {
        this.audio.volume = Math.max(0, Math.min(1, value));

        // Unmute if volume is changed while muted
        if (this.isMuted && value > 0) {
            this.isMuted = false;
            this.audio.muted = false;
            this.muteBtn.querySelector('.icon-sound').style.display = 'block';
            this.muteBtn.querySelector('.icon-mute').style.display = 'none';
        }
    }

    previousTrack() {
        let newIndex = this.currentTrackIndex - 1;
        if (newIndex < 0) {
            newIndex = this.playlist.length - 1;
        }
        this.loadTrack(newIndex);
    }

    nextTrack() {
        let newIndex = this.currentTrackIndex + 1;
        if (newIndex >= this.playlist.length) {
            newIndex = 0;
        }
        this.loadTrack(newIndex);
    }
}

// ===========================
// INITIALIZATION
// ===========================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize particle system
    const canvas = document.getElementById('particles');
    const particleSystem = new ParticleSystem(canvas);

    // Initialize music player
    const audioElement = document.getElementById('bgMusic');
    const musicPlayer = new MusicPlayer(audioElement);

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        particleSystem.destroy();
    });
});

// ===========================
// PERFORMANCE OPTIMIZATION
// ===========================

// Pause animations when tab is not visible
document.addEventListener('visibilitychange', () => {
    const audio = document.getElementById('bgMusic');
    if (document.hidden) {
        audio.pause();
    } else {
        audio.play().catch(() => {
            console.log('Playback prevented after tab focus');
        });
    }
});