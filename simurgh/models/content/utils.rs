use super::ContentBlock;
use std::collections::HashSet;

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
            | ContentBlock::Iframe { .. }
            | ContentBlock::LayoutFlex { .. }
            | ContentBlock::CheckList { .. } => {}
        }
    }

    usages
}
