import { seoPage } from "@/lib/seo";
import type { Metadata } from "next";
import { getProfile } from "@/lib/database/profile";

export const metadata = seoPage("/about", "关于 Edison Chai", "了解 Edison Chai 的软件开发、产品设计与生活记录。");

export default function About() {
  const profile = getProfile();
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">
          <i aria-hidden="true" />
          ABOUT / 关于
        </p>
        <h1>关于我</h1>
        {profile && <p>{profile.headline}</p>}
      </header>
      {profile && (
        <div className="about-layout">
          <div className="prose">
            {profile.introduction.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
            <h2>联系</h2>
            <p>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </p>
          </div>
          <aside>
            <div className="about-card">
              <div className="about-avatar">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/avatar.jpg" alt="" />
              </div>
              <h3>{profile.name}</h3>
              <p>{profile.description}</p>
            </div>
            <dl className="fact-list">
              {profile.location && (
                <div>
                  <dt>所在地</dt>
                  <dd>{profile.location}</dd>
                </div>
              )}
              <div>
                <dt>邮箱</dt>
                <dd>
                  <a href={`mailto:${profile.email}`}>联系</a>
                </dd>
              </div>
              <div>
                <dt>GitHub</dt>
                <dd>
                  <a href={profile.github} target="_blank" rel="noreferrer">
                    GitHub ↗
                  </a>
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      )}
    </>
  );
}
