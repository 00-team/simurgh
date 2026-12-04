use crate::{config::Config, models::AppErr};

pub fn verify_slug(slug: &str) -> Result<(), AppErr> {
    if matches!(slug, "tags" | "categories") {
        return nest::err!(BadSlug);
    }

    if slug.len() < 3 || slug.len() > 255 {
        return nest::err!(BadSlug);
    }

    for ch in slug.chars() {
        if ch.is_ascii_alphabetic() || ch.is_ascii_digit() || ch == '-' {
            continue;
        }

        return nest::err!(BadSlug);
    }

    Ok(())
}

pub trait CutOff {
    fn cut_off(&mut self, len: usize);
}

impl CutOff for String {
    fn cut_off(&mut self, len: usize) {
        let mut idx = len;
        loop {
            if self.is_char_boundary(idx) {
                break;
            }
            idx -= 1;
        }
        self.truncate(idx);
    }
}

impl CutOff for Option<String> {
    fn cut_off(&mut self, len: usize) {
        if let Some(v) = self {
            let mut idx = len;
            loop {
                if v.is_char_boundary(idx) {
                    break;
                }
                idx -= 1;
            }
            v.truncate(idx)
        }
    }
}

#[allow(dead_code)]
pub async fn send_sms_prefab(phone: &str, body_id: i64, args: Vec<String>) {
    log::info!("\nsending sms to {phone}:\n\n{args:?}\n");

    let conf = Config::get();
    let request = conf.smsc.post(conf.melipayamak_url.clone());

    #[derive(serde::Serialize, Debug)]
    #[serde(rename_all = "camelCase")]
    struct Body {
        body_id: i64,
        to: String,
        args: Vec<String>,
    }

    let body = Body { body_id, to: phone.to_string(), args };
    let Ok(_) = request.json(&body).send().await else {
        log::error!("error sending sms");
        return;
    };
}
