'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eyebrow, MaskLines } from './ui';

const EMAIL = 'raogba012@gmail.com';
const TOPICS = ['General enquiry', 'Programmes & events', 'Donations', 'Portal support'];

const field =
    'w-full bg-transparent border-0 border-b border-parade/25 focus:border-parade focus:outline-none py-3 font-body text-lg text-parade placeholder:text-parade/35 transition-colors';

export const Contact = () => {
    const [topic, setTopic] = useState(TOPICS[0]);
    const [sent, setSent] = useState(false);

    // There is no mail server behind this page, so the form opens the visitor's own email app, ready to send.
    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
        window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`${topic}: message from ${f.get('name')}`)}&body=${encodeURIComponent(body)}`;
        setSent(true);
    };

    return (
        <section id="contact" className="relative bg-chalk text-parade py-28 md:py-40">
            <div className="mx-auto max-w-7xl px-6 md:px-10 grid lg:grid-cols-12 gap-16">
                <div className="lg:col-span-5">
                    <Eyebrow>Get in touch</Eyebrow>
                    <h2 className="mt-6 font-display font-black uppercase text-[clamp(3rem,8vw,7rem)] leading-[0.88]">
                        <MaskLines
                            lines={[
                                'Write',
                                <span key="u" className="text-braid">
                                    to us.
                                </span>,
                            ]}
                        />
                    </h2>
                    <p className="mt-8 max-w-sm font-body text-lg text-parade/70 leading-relaxed">
                        Questions about programmes, events or the portal? Send a message and the association will reply.
                    </p>
                    <a
                        href={`mailto:${EMAIL}`}
                        className="group mt-10 inline-flex flex-col font-display font-extrabold uppercase text-3xl md:text-4xl"
                    >
                        <span>{EMAIL}</span>
                        <span className="h-[3px] w-full bg-braid origin-left scale-x-[0.28] group-hover:scale-x-100 transition-transform duration-500" />
                    </a>
                </div>

                <div className="lg:col-span-7">
                    <AnimatePresence mode="wait">
                        {sent ? (
                            <motion.div
                                key="sent"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="rounded-3xl bg-white p-10 md:p-14 border border-parade/10"
                            >
                                <p className="font-display font-black uppercase text-5xl">Almost there.</p>
                                <p className="mt-4 font-body text-lg text-parade/70 leading-relaxed">
                                    Your email app should have opened with the message ready. Press send there. If
                                    nothing opened, write to <b>{EMAIL}</b> directly.
                                </p>
                                <button
                                    onClick={() => setSent(false)}
                                    className="mt-8 font-body font-semibold underline"
                                >
                                    Edit the message
                                </button>
                            </motion.div>
                        ) : (
                            <motion.form
                                key="form"
                                onSubmit={submit}
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-10%' }}
                                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                                className="rounded-3xl bg-white p-8 md:p-12 border border-parade/10 space-y-8"
                            >
                                <fieldset>
                                    <legend className="font-label text-[11px] uppercase tracking-[0.25em] text-parade/55 mb-3">
                                        What is it about?
                                    </legend>
                                    <div className="flex flex-wrap gap-2">
                                        {TOPICS.map((t) => (
                                            <button
                                                type="button"
                                                key={t}
                                                aria-pressed={topic === t}
                                                onClick={() => setTopic(t)}
                                                className={`px-4 py-2 rounded-full text-sm font-body font-semibold border transition-colors ${topic === t ? 'bg-parade text-white border-parade' : 'border-parade/20 hover:border-parade/60'}`}
                                            >
                                                {t}
                                            </button>
                                        ))}
                                    </div>
                                </fieldset>
                                <div className="grid md:grid-cols-2 gap-8">
                                    <label className="block">
                                        <span className="font-label text-[11px] uppercase tracking-[0.25em] text-parade/55">
                                            Name
                                        </span>
                                        <input
                                            name="name"
                                            required
                                            autoComplete="name"
                                            className={field}
                                            placeholder="Your name"
                                        />
                                    </label>
                                    <label className="block">
                                        <span className="font-label text-[11px] uppercase tracking-[0.25em] text-parade/55">
                                            Email
                                        </span>
                                        <input
                                            name="email"
                                            type="email"
                                            required
                                            autoComplete="email"
                                            className={field}
                                            placeholder="you@example.com"
                                        />
                                    </label>
                                </div>
                                <label className="block">
                                    <span className="font-label text-[11px] uppercase tracking-[0.25em] text-parade/55">
                                        Message
                                    </span>
                                    <textarea
                                        name="message"
                                        required
                                        rows={4}
                                        className={`${field} resize-none`}
                                        placeholder="How can we help?"
                                    />
                                </label>
                                <button className="group relative overflow-hidden rounded-full bg-parade text-white h-14 px-9 font-body font-bold">
                                    <span className="absolute inset-0 bg-braid translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out" />
                                    <span className="relative group-hover:text-ink transition-colors">
                                        Send message →
                                    </span>
                                </button>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </section>
    );
};
