use std::collections::HashSet;
use super::ContentBlock;

pub fn content_usages(blocks: &[ContentBlock]) -> HashSet<i64> {
    let mut usages = HashSet::with_capacity(blocks.len());

    for bd in blocks {
        match bd {
            ContentBlock::Image { record_id, .. }
            | ContentBlock::Audio { record_id, .. }
            | ContentBlock::Video { record_id, .. } => {
                if let Some(rid) = record_id {
                    usages.insert(*rid);
                }
            }
            ContentBlock::Break
            | ContentBlock::Empty
            | ContentBlock::Map { .. }
            | ContentBlock::Text { .. }
            | ContentBlock::List { .. }
            | ContentBlock::Heading { .. }
            | ContentBlock::IFrame { .. }
            | ContentBlock::CheckList { .. } => {}
        }
    }

    usages
}
