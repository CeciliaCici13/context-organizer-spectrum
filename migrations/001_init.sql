create table entries (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('inspiration', 'to-do', 'trouble-spot', 'to-read')),
  theme       text not null,
  content     text not null,
  created_at  timestamptz not null default now(),
  ai_confidence float not null,
  user_corrected boolean not null default false,
  status      text not null default 'open' check (status in ('open', 'resolved', 'archived'))
);

create table themes (
  category  text not null check (category in ('inspiration', 'to-do', 'trouble-spot', 'to-read')),
  name      text not null,
  primary key (category, name)
);

create index entries_created_at_idx on entries (created_at desc);
create index entries_category_idx on entries (category);
