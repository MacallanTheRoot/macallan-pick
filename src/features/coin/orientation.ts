import { Euler, Quaternion, Vector3 } from 'three'

const turnAxis = new Vector3(0, 1, 0)

export function orientCoin(output: Quaternion, euler: Euler, yaw: Quaternion, pose: {
  pitch: number; roll: number; spin: number
}) {
  return output.setFromEuler(euler.set(pose.pitch, 0, pose.roll))
    .multiply(yaw.setFromAxisAngle(turnAxis, pose.spin))
}
