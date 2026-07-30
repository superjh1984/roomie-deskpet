# Image generation contract

Use the group photo only as an identity and clothing reference. Generate each
person separately to reduce identity swaps.

## Crawl sheet

```text
Use case: identity-preserve
Asset type: two-frame photorealistic desktop-pet crawl sprite source
Input image: use only the specified person in the supplied group photo.
Create exactly two separate full-body depictions of the same person in two
alternating phases of crawling naturally on all fours, while remaining
completely human. Side-on, facing right. Pose A: right hand and left knee
forward. Pose B: left hand and right knee forward. The whole human body is
crawling, not an animal body and not a head swap.
Closely preserve the face, hairstyle, build, and original clothing. Remove all
props and reconstruct complete arms, hands, legs, and feet.
Place the two non-overlapping subjects side by side, fully visible and similarly
scaled.
Use one perfectly flat solid #ff00ff chroma-key background. No floor, shadow,
gradient, texture, reflection, text, or watermark.
Avoid extra limbs, animal features, standing, sitting, front-facing poses,
overlap, and cropping.
```

Add one short identity block describing only the selected person's position,
hair, build, and clothing.

## Kneeling reaction

```text
Use case: identity-preserve
Asset type: photorealistic desktop-pet reaction sprite
Input image: use only the specified person in the supplied group photo.
Create exactly one complete full-body depiction of the same person kneeling
upright on both knees and facing directly toward the viewer. Keep the torso
upright, both knees on the ground, lower legs and feet visible, and both hands
resting on the thighs. Keep the subject completely human.
Closely preserve the face, hairstyle, build, and original clothing. Remove all
props and reconstruct complete limbs. Use an earnest, slightly funny expression
with the mouth slightly open as if speaking.
Center exactly one person with the entire body visible and generous padding.
Use one perfectly flat solid #ff00ff chroma-key background. No floor, shadow,
gradient, texture, reflection, text, or watermark.
Avoid crawling, standing, sitting cross-legged, animal features, extra limbs,
props, and cropping.
```

## Acceptance

- Correct person and clothing in every frame.
- Exactly two crawl figures and one kneeling figure.
- Entire head, hair, hands, knees, and feet visible.
- Background is uniform and absent from the subject.
- No prop remnants, merged limbs, duplicate fingers, or animal anatomy.
